"""The tone only the young hear (the page ``hearingage``): the figures its texts state, that what a year takes is never given
back, the refusals and the check cases."""

import math
from itertools import pairwise
from statistics import NormalDist

import pytest

from staunlabor.domain.checks import hearingage as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hearing_range as engine
from staunlabor.domain.experiments.hearing_range import (
    AGES,
    PITCHES_HZ,
    Ears,
    Tone,
    edge_hz,
    figures,
    loss_db,
    needed_db,
)

EARS: tuple[Ears, ...] = ("men", "women")
#: Kurakata, Mizunami and Matsushita 2005, tables 1 and 2: 16 kHz's spread among the young, its P10 and P90, and 18 kHz's P50.
SPREAD_16K, P10_16K, P90_16K, QUIET_18K = 17.5, 17.8, 62.6, 69.1
#: Medians at 14 kHz, dB over the young ear's standard: men of 30 to 39 in Japan (Kurakata and others 2011, table 2), people of
#: 31 to 40 in Jinan (Wang and others 2021, table 1).
JAPAN_30S, JINAN_30S = 24.6, 60.0


def loss(hz: float, age: float, ears: Ears = "men") -> float:
    return loss_db(PITCHES_HZ.index(hz), age, ears)


def last(hz: float, level: float, ears: Ears = "men") -> float:
    age = figures(Tone(hz, level, ears)).last_age
    assert age is not None
    return age


def test_the_oldest_lose_the_climbing_tone_first_and_the_youngest_hears_it_to_the_top() -> None:
    page = Tone()
    assert (page.hz, page.level_db, page.ears) == (1000.0, 60.0, "men")
    assert all(figures(page).hears)
    order = [sum(figures(Tone(1000 * 16 ** (k / 200))).hears) for k in range(201)]
    assert order == sorted(order, reverse=True)
    assert figures(Tone(16_000.0)).hears == (True, True, False, False, False, False)
    for level in (40.0, 60.0, 80.0):
        edges = figures(Tone(level_db=level)).edges_hz
        assert list(edges) == sorted(edges, reverse=True)


def test_the_young_ear_is_weak_at_the_top_itself() -> None:
    assert [round(needed_db(hz, 18, "men")) for hz in (12_500.0, 16_000.0)] == [12, 40]
    assert round(QUIET_18K) == 69
    # A tone of 60 dB is 20 dB over what 16 kHz takes at 18, used up at a little over 32.
    assert round(60 - needed_db(16_000, 18, "men")) == 20
    assert f"{last(16_000, 60):.1f}" == "32.5"
    assert f"{last(16_000, 60) - 18:.1f}" == "14.5"


def test_a_hundred_times_the_power_moves_16_khz_from_32_to_41_years() -> None:
    assert math.isclose(10 ** ((80 - 60) / 10), 100)
    assert (math.floor(last(16_000, 60)), math.floor(last(16_000, 80))) == (32, 41)


def test_the_losses_the_text_names() -> None:
    assert [f"{loss(14_000, age):.1f}" for age in (20, 35, 40)] == ["0.9", "22.4", "33.0"]
    assert f"{loss(1000, 40):.1f}" == "1.6"
    alpha, beta = engine.HIGH[PITCHES_HZ.index(14_000) - len(engine.MEN)]
    assert (alpha, beta) == (0.32, 1.5)
    assert len(PITCHES_HZ) == 13


def test_single_ears_and_other_measurements_lie_far_from_the_curve() -> None:
    young = NormalDist(engine.QUIET_DB[-1], SPREAD_16K)
    assert f"{young.inv_cdf(0.1):.1f}" == f"{P10_16K}"
    assert f"{young.inv_cdf(0.9):.1f}" == f"{P90_16K}"
    assert abs(JAPAN_30S - loss(14_000, 35)) < 3
    assert JINAN_30S - loss(14_000, 35) > 30


def test_men_and_women_differ_below_9000_hz_only() -> None:
    for hz in (1000.0, 4000.0, 8000.0, 8999.0):
        assert needed_db(hz, 60, "men") != needed_db(hz, 60, "women")
    for hz in (9000.0, 12_000.0, 16_000.0):
        assert needed_db(hz, 60, "men") == needed_db(hz, 60, "women")
    assert f"{last(8000, 40):.1f}" == "58.2"
    assert f"{last(8000, 40, 'women'):.1f}" == "63.1"


@pytest.mark.parametrize("ears", EARS)
def test_every_year_takes_something_and_below_the_edge_every_tone_is_heard(ears: Ears) -> None:
    pitches = [1000 * 16 ** (k / 80) for k in range(80)] + [16_000.0]
    for hz in pitches:
        needs = [needed_db(hz, age, ears) for age in range(18, 71)]
        assert all(a < b for a, b in pairwise(needs))
    for level in range(40, 81, 5):
        for age in range(18, 71, 4):
            edge = edge_hz(level, age, ears)
            assert 1000 < edge <= 16_000
            for hz in pitches:
                if abs(hz - edge) > 1e-6:
                    assert (needed_db(hz, age, ears) <= level) == (hz < edge or edge == 16_000)


def test_the_last_age_is_none_or_70_at_the_ends_and_agrees_with_the_edge_between() -> None:
    assert figures(Tone(16_000.0, 40.0)).last_age is None
    assert figures(Tone(1000.0, 40.0)).last_age == 70
    for hz in (9500.0, 12_000.0, 15_000.0):
        assert edge_hz(60, last(hz, 60), "men") == pytest.approx(hz)
    shown = figures(Tone(14_000.0))
    assert (shown.young_db, shown.middle_db) == (needed_db(14_000, 20, "men"), needed_db(14_000, 40, "men"))
    assert [f"{edge / 1000:.1f}" for edge in shown.edges_hz] == ["16.0", "16.0", "14.6", "12.8", "10.6", "7.6"]
    assert AGES == (20, 30, 40, 50, 60, 70)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"hz": 999.0}, "1000 to 16000 Hz"),
        ({"hz": 16_001.0}, "1000 to 16000 Hz"),
        ({"hz": math.nan}, "1000 to 16000 Hz"),
        ({"level_db": 39.0}, "40 to 80 dB"),
        ({"level_db": math.nan}, "40 to 80 dB"),
        ({"ears": "dogs"}, "men's or women's"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Tone(**change)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    checked = {r.key: r for r in results("hearingage")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    # No source adds the threshold and the loss: that is the page's own step, in every case.
    assert all(r.derived for r in checked.values())
    values = {key: r.measured for key, r in checked.items()}
    assert f"{values['fourteen']:.1f}" == "51.4"
    assert f"{values['eight']:.2f}" == "19.35"
    assert f"{values['sixteen']:.1f}" == "32.5"
    assert f"{values['women']:.1f}" == "63.1"
    assert round(values["edge"]) == 14_632
    assert f"{values['japan']:.1f}" == "44.4"
    assert f"{100 * checked['japan'].deviation:.1f}" == "1.4"


def test_the_figures_beside_the_checks() -> None:
    # With the exponent 2, with the women's numbers, the loss at 8 kHz, and the way from 14 to 16 kHz.
    assert round(18.4 + 0.32 * 22**2) == 173
    assert f"{needed_db(8000, 40, 'women'):.1f}" == "17.4"
    assert f"{loss(8000, 40):.2f}" == "6.75"
    low, high = needed_db(14_000, 40, "men"), needed_db(16_000, 40, "men")
    assert (f"{low:.1f}", f"{high:.1f}") == ("51.4", "77.3")
    assert (60 - low) / (high - low) == pytest.approx(1 / 3, abs=0.01)
    assert f"{41.9 + 1.4:.1f}" == "43.3"


def test_the_sources_have_the_numbers_the_engine_uses() -> None:
    quotes = " ".join(source.quote for case in checks.CASES for source in case.sources)
    for alpha in ("α = 0.021", "α = 0.024", "α = 0.029", "β = 0.24", "β = 0.32", "β = 0.36"):
        assert alpha in quotes
        assert float(alpha[4:]) in [a for a, _ in engine.HIGH]
    assert "8k 12.6 … 14 k 18.4 … 16 k 40.2" in quotes
