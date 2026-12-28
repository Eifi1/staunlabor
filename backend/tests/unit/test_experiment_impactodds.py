"""How often a body from space strikes the earth: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import itertools
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import impactodds as checks
from staunlabor.domain.experiments import impact_rate as engine

PAGE = engine.Watch()
#: What the page quotes: tons a day (NASA's CNEOS), the Tunguska body, m, and the felled wood, km², the dinosaurs' body, km, and when, millions of
#: years ago, the largest stone that Wikipedia's table has burst in the air, m, and the experts' waits for a Tunguska, years.
BODY, FELLED, KILLER_KM, AGO, BURSTS, ESTIMATES = (50, 60), 2150, 10, 66, 85, (300, 1000)
DUST = {
    "de-CH": "hundert Tonnen",
    "en": "a hundred tons",
    "es": "cien toneladas",
    "fr": "centaine de tonnes",
    "it": "cento tonnellate",
    "hu": "száz tonna",
    "zh": "一百吨",
}
#: Borovička, Spurný and Brown (arXiv:1502.03307): the flashes' law was fitted from 0.1 to 10 kt, and a newer analysis of them found more hits
#: than it gives at larger sizes, above 6 m.
FLASH_KT, MORE_ABOVE_M = (0.1, 10), 6
CODES = tuple(DUST)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"


def chance(size_m: float, years: float) -> float:
    return engine.figures(engine.Watch(size_m, years)).chance


def words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"exhibits/impactodds/{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["impactodds"]


def test_the_page_starts_with_a_tunguska_and_a_human_lifetime():
    assert engine.Watch(60.0, 80.0, 1908) == PAGE
    f = engine.figures(PAGE)
    assert f"{f.energy_mt:.2f} {f.mean_years:.0f} {f.chance:.3f} {f.of_hundred}" == "10.17 665 0.113 11"


def test_twice_as_wide_is_eight_times_the_energy_and_five_times_as_rare():
    assert engine.energy_kt(120) / engine.energy_kt(60) == pytest.approx(8)
    assert f"{engine.mean_years(120) / engine.mean_years(60):.1f}" == "5.1"
    # The flashes' law below 15 m is another one, and steeper.
    assert f"{engine.mean_years(10) / engine.mean_years(5):.1f}" == "6.5"
    assert round(engine.mean_years(600) / engine.mean_years(60), -1) == 220
    assert round(engine.mean_years(5000) / engine.mean_years(1000)) == 43


def test_the_two_laws_meet_at_15_metres_and_27_years():
    assert f"{engine.JOIN_KT:.0f}" == "164"
    assert engine.flashes_years(engine.JOIN_KT) == pytest.approx(engine.counts_years(engine.JOIN_KT))
    meet = engine.size_for(engine.flashes_years(engine.JOIN_KT))
    assert f"{meet:.0f} {engine.mean_years(meet):.0f}" == "15 27"
    # Everywhere the page takes the shorter of the two waits.
    for size in (2.0, 10.0, 14.0, 17.0, 60.0, 10_000.0):
        kt = engine.energy_kt(size)
        assert engine.mean_years(size) == min(engine.flashes_years(kt), engine.counts_years(kt))


def test_the_waits_the_page_names():
    assert f"{engine.mean_years(10_000) / 1e6:.0f}" == "105"
    assert f"{engine.mean_years(1000) / 1000:.0f}" == "481"
    assert f"{engine.mean_years(5000) / 1e6:.1f}" == "20.8"
    assert f"{engine.mean_years(4.74):.2f} {engine.energy_kt(4.74):.1f}" == "1.15 5.0"
    # Under a year and over a hundred million: where the drawing's angled line ends at the edge.
    assert engine.mean_years(2.0) < 1
    assert engine.mean_years(10_000) > 1e8


def test_the_chances_in_a_lifetime():
    assert f"{chance(60, 80):.0%}" == "11%"
    assert round(1 / chance(1000, 80), -2) == 6000
    assert f"{1 / chance(10_000, 80) / 1e6:.1f}" == "1.3"
    assert f"{chance(60, engine.mean_years(60)):.0%}" == "63%"


def test_the_table_of_wikipedia_waits_up_to_three_times_as_long():
    ratios = {size: years / engine.mean_years(size) for size, years in engine.TABLE}
    assert max(ratios, key=lambda size: ratios[size]) == 200
    assert f"{ratios[200]:.1f}" == "3.2"
    assert abs(ratios[1000] - 1) < 0.1
    assert min(ratios.values()) > 0.9


def test_a_given_place_waits_much_longer():
    share = 4 * math.pi * engine.EARTH_KM**2 / engine.FELLED_KM2
    assert round(share, -3) == 237_000
    assert f"{share * engine.FELLED_KM2 / 1e6:.0f}" == "510"
    assert f"{engine.one_place_years(60) / 1e6:.0f}" == "158"


@pytest.mark.parametrize("size", [2.0, 4.5, 15.0, 15.3, 60.0, 1000.0, 10_000.0])
def test_a_size_has_a_wait_and_the_wait_that_size(size):
    assert engine.size_for(engine.mean_years(size)) == pytest.approx(size)


def test_a_history_only_climbs_and_ends_in_time():
    for seed in range(300):
        hits = engine.history(seed)
        assert hits[0].year == 1.0
        assert hits[-1].year <= 1e8
        for before, after in itertools.pairwise(hits):
            assert after.year >= before.year
            assert after.size_m >= before.size_m
        assert hits[-1].size_m <= engine.LARGEST_M == 50_000


@pytest.mark.parametrize(("size", "years"), [(5.0, 1.0), (60.0, 1000.0), (1000.0, 1e6), (10_000.0, 1e8)])
def test_the_histories_hit_as_often_as_the_chance_says(size, years):
    """The records are drawn, the chance is reckoned: 4000 histories must agree with it within four standard errors."""
    runs = 4000
    hit = sum(any(h.year <= years and h.size_m >= size for h in engine.history(seed)) for seed in range(runs)) / runs
    p = -math.expm1(-years / engine.mean_years(size))
    assert abs(hit - p) < 4 * math.sqrt(p * (1 - p) / runs)


def test_the_first_history_has_no_tunguska_in_the_lifetime():
    hits = engine.history(PAGE.seed)
    largest = max(h.size_m for h in hits if h.year <= PAGE.years)
    assert f"{largest:.0f}" == "44"
    assert f"{hits[-1].size_m / 1000:.1f}" == "5.8"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"size_m": 1.9}, "2 m to 10 km"),
        ({"size_m": 10_001.0}, "2 m to 10 km"),
        ({"size_m": math.nan}, "2 m to 10 km"),
        ({"years": 0.9}, "1 to 100 million"),
        ({"years": 1.1e8}, "1 to 100 million"),
        ({"years": math.nan}, "1 to 100 million"),
        ({"seed": -1}, "whole number"),
        ({"seed": 0.5}, "whole number"),
        ({"seed": 2**32}, "whole number"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_what_the_check_cases_say():
    by_key = {case.key: case for case in checks.CASES}
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    assert f"{by_key['lifetime'].expected():.1f} {by_key['place'].expected() / 1e6:.0f}" == "11.3 158"
    assert 1 - by_key["tunguska"].measured() / 1000 == pytest.approx(1 / 3, abs=0.01)


@pytest.mark.parametrize("code", CODES)
def test_the_page_quotes_the_sources_figures(code: str):
    page = words(code)
    # Chinese counts the 66 million years in 万.
    ago = f"{100 * AGO}万" if code == "zh" else str(AGO)
    for (part, key), figures in {
        ("at", "rain"): (*BODY, FELLED, ago, KILLER_KM),
        ("model", "intro"): (BURSTS, f"{engine.DENSITY:.0f}", f"{engine.SPEED_M_S / 1000:.0f}"),
        ("model", "flashes"): (*FLASH_KT, 15),
        ("computed", "table"): (*ESTIMATES, "3.2", MORE_ABOVE_M, 665),
        ("sweet", "steep"): (15, "5.1", 220, KILLER_KM),
    }.items():
        text = page[part][key].replace(" 万", "万")
        for figure in figures:
            shown = str(figure).replace(".", "," if code in ("es", "fr", "it", "hu") else ".")
            assert re.search(rf"(?<![\d.,]){re.escape(shown)}(?![\d]|[.,]\d)", text), (part, key, shown)
    assert DUST[code] in page["at"]["rain"]
    assert engine.FELLED_KM2 == FELLED
