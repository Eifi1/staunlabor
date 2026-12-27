"""The engine of "How many are calling out there?" against what its page states.

Every figure in the page's sentences is asserted here: Green Bank's 20 and 50 million, one planet
in a hundred million instead of every one; the ranges' 52 % below one, 0.32 in the middle, 28
million on average, 39 % below 10⁻¹⁰ (the paper: 38), eight draws in ten over 67 powers of ten; with
life's rate known 12 % and 2000; the published estimates' eleven powers. The closed form against
random draws and small steps, the generator, the refusals, and the checks with their sources.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import drake as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import drake_equation as engine
from staunlabor.domain.experiments import drake_odds, drake_tally

pytestmark = pytest.mark.unit

LOW = engine.Guess()
HIGH = engine.Guess(1.0, 0.5, 5.0, 1.0, 1.0, 0.2, 1e8)
PAPER = drake_odds(50.0)
KNOWN = drake_odds(0.0)
#: What the meeting of 1961 itself concluded: "there were probably between 1000 and 100,000,000 planets with civilizations in the
#: Milky Way Galaxy" (Wikipedia, "Drake equation", read on 2026-12-26).
MEETING = (1000, 100_000_000)
#: "As many as 40 billion Earth-sized planets orbiting in the habitable zones", about 100 billion stars: "roughly 0.4" (the same).
EARTH_SIZED, STARS = 40e9, 100e9


def _text() -> dict:
    root = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/drake/de-CH.json"
    return json.loads(root.read_text(encoding="utf-8").replace("\u00a0", " "))["experiments"]["drake"]


def test_the_guesses_of_1961_give_twenty_and_fifty_million():
    assert engine.civilizations(LOW) == pytest.approx(20)
    assert engine.civilizations(HIGH) == pytest.approx(50e6)
    # Two and a half million times as many.
    assert engine.civilizations(HIGH) / engine.civilizations(LOW) == pytest.approx(2.5e6)


def test_the_page_tells_the_products_and_the_meeting_s_own_range_apart():
    trick = _text()["sweet"]["trick"]
    assert "ergeben malgenommen 20, die höchsten 50 Millionen" in trick
    assert f"{MEETING[0]} bis {MEETING[1] // 10**6} Millionen" in trick


def test_the_third_factor_is_an_upper_figure_for_earth_sized_planets():
    share = f"bis zu rund {EARTH_SIZED / STARS:.1f} erdgrosse"
    assert share in _text()["model"]["known"] and share in _text()["play"]["habitable_hint"]


def test_one_guess_alone_takes_twenty_far_below_one():
    assert engine.civilizations(replace(LOW, life=1e-8)) == pytest.approx(2e-7)
    # The first three as estimated from measurements today: 2 stars a year, nearly all with planets, 0.4 habitable ones.
    assert engine.civilizations(replace(LOW, rate=2.0, planets=1.0, habitable=0.4)) == pytest.approx(80)


def test_the_paper_s_ranges_put_half_the_answers_below_one():
    assert round(100 * PAPER.below_one) == 52
    assert round(PAPER.median, 2) == 0.32
    assert round(PAPER.mean / 1e6) == 28
    # The paper says "nearly 38 %"; its model worked out exactly gives a good 39 %.
    assert round(100 * PAPER.below_universe, 1) == 39.4


def test_eight_draws_in_ten_spread_over_67_powers_of_ten():
    assert (round(PAPER.low_power), round(PAPER.high_power)) == (-61, 6)
    assert round(PAPER.high_power - PAPER.low_power) == 67
    # The published estimates lie between 3·10⁻⁴ and 10⁸.
    assert math.log10(1e8 / 3e-4) == pytest.approx(11.5, abs=0.1)


def test_the_mean_lies_above_more_than_nine_draws_in_ten():
    assert PAPER.high_power < 6.1 < math.log10(PAPER.mean)
    # The preprint's own mean, 27 million, and what a thousand draws scatter about 52 %.
    assert round(100 * math.sqrt(PAPER.below_one * (1 - PAPER.below_one) / 1000), 1) == 1.6


def test_with_life_known_an_eighth_or_so_is_still_below_one():
    assert round(100 * KNOWN.below_one) == 12
    assert round(KNOWN.median, -1) == 2000
    assert KNOWN.below_universe == 0
    assert 10 ** engine.life_power(0.0, 50.0) == pytest.approx(1 - math.exp(-1))
    assert round(100 * 10 ** engine.life_power(0.0, 0.0)) == 63


def test_the_more_uncertain_life_is_the_more_answers_lie_below_one_and_the_mean_hardly_moves():
    odds = [drake_odds(s) for s in (0.0, 2.0, 10.0, 25.0, 50.0)]
    below = [o.below_one for o in odds]
    assert below == sorted(below) and round(100 * odds[2].below_one) == 41
    assert all(27e6 < o.mean < 36e6 for o in odds)


def test_the_closed_form_is_six_uniform_numbers_added():
    # The same by adding one factor after another on a fine grid, each a moving average.
    step = 0.01
    shares = [1.0]
    for low, high in engine.RANGES:
        n = round((high - low) / step)
        grown = [0.0] * (len(shares) + n - 1)
        for i, share in enumerate(shares):
            grown[i] += share / n
            if i + n < len(grown):
                grown[i + n] -= share / n
        running = 0.0
        shares = [running := running + g for g in grown]
    for power in (-3.0, 0.0, 3.5, 8.0):
        # Every factor's slot counts from its middle: six halves of a step.
        upto = round((power - engine.FLOOR) / step) - 3
        assert engine._six_below(power) == pytest.approx(sum(shares[:upto]) + shares[upto] / 2, abs=1e-4)


def test_finer_steps_change_nothing(monkeypatch):
    monkeypatch.setattr(engine, "STEPS", 16_000)
    for spread, rough in ((50.0, PAPER), (0.0, KNOWN)):
        fine = engine.odds(spread)
        assert fine.below_one == pytest.approx(rough.below_one, abs=1e-6)
        assert fine.median == pytest.approx(rough.median, rel=1e-4)


@pytest.mark.parametrize("spread", [0.0, 3.0, 10.0, 50.0])
def test_the_draws_fall_as_expected(spread: float):
    shares = engine.expected(spread)
    assert sum(shares) == pytest.approx(1)
    count = 4000
    for got, share in zip(drake_tally(7, count, spread), shares, strict=True):
        assert abs(got - share * count) <= 5 * math.sqrt(share * count) + 1


def test_one_is_always_the_border_of_two_columns():
    for spread in (0.0, 4.0, 4.5, 15.0, 15.5, 50.0):
        assert engine.TOP_POWER % engine.column_width(spread) == 0
    shares, width = engine.expected(50.0), engine.column_width(50.0)
    assert sum(shares[: engine.COLUMNS - engine.TOP_POWER // width]) == pytest.approx(PAPER.below_one)
    # What lies below the first column's top counts in it.
    assert shares[0] < 0.02


def test_a_draw_is_the_same_every_time_and_within_the_ranges():
    for index in range(200):
        powers = engine.draw(3, index, 50.0)
        assert powers == engine.draw(3, index, 50.0)
        others = [p for i, p in enumerate(powers) if i != engine.LIFE]
        assert all(low <= p <= high for p, (low, high) in zip(others, engine.RANGES, strict=True))
        assert powers[engine.LIFE] <= 0
    assert engine.draw(3, 0, 50.0) != engine.draw(4, 0, 50.0)


def test_life_s_share_is_the_rate_when_rare_and_all_when_common():
    assert engine.life_power(-1.0, 50.0) == -50.0
    assert engine.life_power(1.0, 50.0) == 0.0
    assert engine.life_power(-1.0, 16.9) == pytest.approx(-16.9)


@pytest.mark.parametrize("name", list(engine.BOUNDS))
def test_a_guess_outside_its_range_is_refused(name: str):
    low, high = engine.BOUNDS[name]
    for bad in (low / 2, high * 2, math.nan):
        with pytest.raises(ValueError, match=name):
            replace(LOW, **{name: bad})


def test_other_nonsense_is_refused():
    for spread in (-1.0, 51.0, math.nan):
        with pytest.raises(ValueError, match="powers of ten"):
            engine.odds(spread)
    with pytest.raises(ValueError, match="naught or more"):
        engine.draw(-1, 0, 50.0)
    with pytest.raises(ValueError, match="at most"):
        engine.tally(1, engine.MOST_DRAWS + 1, 50.0)


def test_the_checks_hold_and_quote_what_they_use():
    found = {r.key: r for r in results("drake")}
    assert list(found) == ["low", "high", "alone", "median", "mean", "known_life"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [k for k, r in found.items() if r.derived] == ["known_life"]
    assert "minimum N of 20" in checks._PRODUCTS.quote and "50,000,000" in checks._PRODUCTS.quote
    for said in ("27 million", "0.32", "52 %"):
        assert said in checks._RESULTS.quote
