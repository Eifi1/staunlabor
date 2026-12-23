"""The still's engine against the numbers its page states.

Every figure in the page's catalogue sentences is asserted here: the pot's 10 per cent
and the 12.4 by volume; the vapour over it, about half alcohol; the strengths after one
to twenty boilings; where water, alcohol and their mixtures boil; van Laar's factors, 5.4
and 2.5; how easily each leaves, 9.5 times and 1.1 the other way; the stop at 96.5 per
cent beside the measured 95.5 and 95.63; the 46 measured pairs, 2.2 points off at most and
0.6 on average; benzene and toluene, 2.3 to 2.6 and 99.4 after eight; how far the vapour
pressures are carried beyond their range; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import itertools

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import distillation, still_figures

pytestmark = pytest.mark.unit

e = distillation
Still = e.Still
PAGE = Still()

#: What the prose quotes from other pages, read 2026-12-23. Wikipedia, "Ethanol (data page)", aqueous
#: solutions after Lange's Handbook: mass fraction 10.0 %, volume concentration 12.40 %. "Azeotrope", after
#: NIST: 95.63 % ethanol by mass boils at 78.2 °C, ethanol at 78.4, water at 100. "Rectified spirit": "a
#: practical limit of 97.2% ABV (95.6% by mass)". "Alcohol by volume": wine 5.5–16 %, most often 12.5–14.5.
VOLUME_PCT_OF_10 = 12.40
NIST_STOP_PCT, NIST_STOP_C = 95.63, 78.2
LIGHT_WINE = (5.5, 12.5)
#: "Antoine equation": the second set for ethanol, 77 to 243 °C, and the ends of the first sets.
ETHANOL_HOT = (7.68117, 1332.04, 199.200)
ETHANOL_TO_C, BENZENE_TO_K = 80, 354.07


def said(value: float, digits: int = 1) -> str:
    return f"{value:.{digits}f}"


def steps(pair: str = "spirit", start: float = 10.0) -> list[float]:
    return list(still_figures(Still(pair, start, 20)).steps_pct)


def test_the_pot_holds_a_light_wine_and_half_its_vapour_is_alcohol():
    assert (PAGE.pair, PAGE.start_pct, PAGE.times) == ("spirit", 10.0, 0)
    assert LIGHT_WINE[0] < VOLUME_PCT_OF_10 < LIGHT_WINE[1]
    f = still_figures(PAGE)
    assert (said(f.vapour_pct), said(f.boils_c), said(f.ease)) == ("51.4", "91.6", "9.5")
    # 10 to 90 becomes about 95 to 90.
    assert f.vapour_pct == pytest.approx(95 / 185 * 100, abs=0.03)


def test_every_boiling_makes_it_stronger_by_less():
    at = steps()
    assert [said(w) for w in at[1:6]] == ["51.4", "77.9", "85.2", "88.6", "90.5"]
    assert (said(at[10]), said(at[20])) == ("94.2", "95.9")
    gains = [b - a for a, b in itertools.pairwise(at)]
    assert gains == sorted(gains, reverse=True) and gains[-1] > 0
    # From any strength below it, it never passes the stop.
    for start in (0.1, 1.0, 40.0, 96.0):
        assert max(steps(start=start)) < (still_figures(PAGE).stop_pct or 0)


def test_the_stop_lies_a_point_above_the_measured_one_and_boils_coldest():
    f = still_figures(PAGE)
    assert f.stop_pct is not None and f.stop_c is not None
    assert said(f.stop_pct) == "96.5" and said(f.stop_c) == "78.2" == said(NIST_STOP_C)
    assert 95.5 < NIST_STOP_PCT < 96 and 0 < f.stop_pct - NIST_STOP_PCT < 1
    assert e.ease("spirit", f.stop_pct) == pytest.approx(1, abs=1e-9)
    everywhere = [e.boiling_c("spirit", w) for w in range(101)]
    assert min(everywhere) >= f.stop_c - 1e-9
    assert (said(everywhere[0]), said(everywhere[100])) == ("100.0", "78.3")


def test_beyond_the_stop_boiling_makes_it_weaker():
    at = steps(start=99.0)
    assert at == sorted(at, reverse=True) and at[-1] > 96.5
    assert still_figures(Still(start_pct=99.0)).gain < 0


def test_the_last_water_leaves_more_easily_than_the_alcohol():
    assert (said(e.eagerness("spirit", 0.0)[0]), said(e.eagerness("spirit", 100.0)[1])) == ("5.4", "2.5")
    alone = e._alone_atm("water", 78.3)
    assert said(alone, 2) == "0.44" and said(e._alone_atm("ethanol", 78.3)) == "1.0"
    assert said(1 / e.ease("spirit", 100.0)) == "1.1"
    assert alone * e.eagerness("spirit", 100.0)[1] == pytest.approx(1 / e.ease("spirit", 100.0), abs=2e-3)


def test_the_model_keeps_to_the_46_measured_pairs():
    off = [(abs(e.vapour_pct("spirit", w) - v), w) for w, v in e.MEASURED]
    assert len(off) == 46 and max(off)[0] < 2.2 and said(max(off)[0]) == "2.1"
    assert said(sum(d for d, _ in off) / 46) == "0.6"
    # Worst with very little alcohol; above 20 per cent within 0.6.
    assert max(off)[1] == 0.76 and max(d for d, w in off if w > 20) < 0.6
    assert (95.50, 95.50) in e.MEASURED
    # The curve runs so near the diagonal that a tenth of a point shifts the stop by a whole one.
    assert e.vapour_pct("spirit", 95.5) - 95.5 == pytest.approx(0.1, abs=0.02)


def test_benzene_and_toluene_come_apart_as_far_as_one_likes():
    f = still_figures(Still("alike"))
    assert f.stop_pct is None and f.stop_c is None and e.eagerness("alike", 30.0) == (1.0, 1.0)
    ratios = [e.ease("alike", w) for w in range(101)]
    assert (said(min(ratios)), said(max(ratios))) == ("2.3", "2.6")
    at = steps("alike")
    assert at == sorted(at) and said(at[8]) == "99.4" and 100 - at[20] < 1e-5


def test_the_vapour_pressures_are_carried_past_their_range_with_care():
    a, b, c = ETHANOL_HOT
    second = 10 ** (a - b / (c + 100)) / 760
    assert e._alone_atm("ethanol", 100.0) / second == pytest.approx(1.002, abs=5e-4)
    assert e.boiling_c("spirit", 10.0) > ETHANOL_TO_C and said(BENZENE_TO_K - 273.15, 0) == "81"
    assert said(e.boiling_c("alike", 0.0), 0) == "111"


def test_the_staircase_has_as_many_steps_by_molecules():
    """``α`` acts on the ratio of the molecules as on the ratio of the weights."""
    for pair in e.PAIRS:
        for w in (0.5, 30.0, 97.0):
            x = e._of_molecules(pair, w)
            alpha = e.ease(pair, w)
            assert e._of_molecules(pair, e.vapour_pct(pair, w)) == pytest.approx(alpha * x / (alpha * x + 1 - x))


def test_both_liquids_together_push_with_one_atmosphere():
    for pair, (first, second, _, _) in e.PAIRS.items():
        for w in (0.0, 5.0, 60.0, 100.0):
            t, x, (g1, g2) = e.boiling_c(pair, w), e._of_molecules(pair, w), e.eagerness(pair, w)
            total = x * g1 * e._alone_atm(first, t) + (1 - x) * g2 * e._alone_atm(second, t)
            assert total == pytest.approx(1, abs=1e-9)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"pair": "oil"}, "the pair is"),
        ({"start_pct": 0.0}, "the pot holds"),
        ({"start_pct": 100.0}, "the pot holds"),
        ({"start_pct": float("nan")}, "the pot holds"),
        ({"times": 21}, "a whole number of times"),
        ({"times": -1}, "a whole number of times"),
        ({"times": 1.5}, "a whole number of times"),
    ],
)
def test_what_cannot_be_boiled_is_refused(change: dict[str, object], words: str):
    with pytest.raises(ValueError, match=words):
        Still(**change)  # type: ignore[arg-type]


def test_a_share_that_is_none_is_refused():
    for ask in (e.ease, e.vapour_pct, e.boiling_c):
        with pytest.raises(ValueError, match="a share is"):
            ask("spirit", 101.0)
        with pytest.raises(ValueError, match="the pair is"):
            ask("oil", 10.0)


def test_the_checks_say_what_the_page_says():
    found = {r.key: r for r in results("still")}
    assert list(found) == ["vapour", "thrice", "stop", "coldest", "above", "alike"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["thrice", "alike"]
    assert said(found["thrice"].expected, 2) == "84.95" and said(found["alike"].expected, 2) == "96.34"
    assert said(98.07 - 97.90, 2) == "0.17" and found["above"].tolerance * 97.90 < 0.17
    # The steps' own numbers: between the rows, and Fenske's ratios at the two ends.
    assert said(77.64 + (53.10 - 52.86) / (56.94 - 52.86) * (78.62 - 77.64), 2) == "77.70"
    ends = [(10.0, "105.5", "2.385"), (still_figures(Still("alike", 10.0, 6)).liquid_pct, "80.7", "2.594")]
    for w, boils, ratio in ends:
        assert (said(e.boiling_c("alike", w)), said(e.ease("alike", w), 3)) == (boils, ratio)
    assert said((2.385 * 2.594) ** 3 / 9) == "26.3"
