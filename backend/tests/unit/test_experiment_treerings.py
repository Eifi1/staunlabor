"""The calendar in the wood (the page ``treerings``): the figures its texts state, t against a line fitted by hand, chance against
forests without a common weather, the status line's cases, the refusals and the check cases."""

import json
import math
from dataclasses import replace
from functools import cache
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tree_rings as engine
from staunlabor.domain.experiments.tree_rings import Setup, any_of, calendar, figures, grow, scan, tail, true_lag

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/treerings"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()


@cache
def _followed(s: Setup) -> tuple[int, ...]:
    """Every wood fixed where its t is highest."""
    placed = (0,)
    while len(placed) < engine.WOODS:
        placed += (max(scan(s, placed), key=lambda match: match.t).lag,)
    return placed


def _truth(s: Setup) -> tuple[int, ...]:
    return tuple(true_lag(s, wood) for wood in range(engine.WOODS))


def test_the_page_starts_with_five_woods_that_reach_back_to_1666() -> None:
    assert (PAGE.rings, PAGE.overlap, PAGE.share_pct) == (120, 60, 60)
    assert _followed(PAGE) == _truth(PAGE) == (0, 60, 120, 180, 240)
    years = _truth(PAGE)[-1] + PAGE.rings
    assert (years, engine.LAST_YEAR - years + 1) == (360, 1666)


def test_the_second_wood_fits_best_with_its_last_ring_in_1965() -> None:
    shown = figures(PAGE, (0,), 60)
    assert shown.best == shown.match
    assert engine.LAST_YEAR - shown.best.lag == 1965
    assert f"{shown.match.compared} {shown.match.r:.2f} {shown.match.t:.2f} {shown.positions}" == "56 0.61 5.60 91"
    assert f"{figures(PAGE, (0,), 0).match.t:.2f}" == "0.33"


def test_the_filter_takes_out_a_steady_growth_and_leaves_a_single_wide_ring() -> None:
    assert engine._indices(tuple(1.01**k for k in range(9))) == pytest.approx([math.log(100)] * 5, abs=3e-4)
    assert engine._indices((1.0, 1.0, 2.0, 1.0, 1.0)) == pytest.approx([math.log(100 * 2 / 1.2)])


def test_woods_with_only_weather_differ_by_nothing_but_their_age() -> None:
    # 90 % is the slider's end; the share is there in the logarithms before any filter.
    s = Setup(160, 100, 90, 5)
    aged = [
        math.log(engine.OLD_MM + engine.YOUNG_MM * math.exp(-(159 - ring) / engine.FADES_YEARS)) for ring in range(160)
    ]
    first, second = ([math.log(w) - a for w, a in zip(widths, aged, strict=True)] for widths in grow(s)[:2])
    assert engine._correlation(tuple(first[60:]), tuple(second[:100])) == pytest.approx(0.9, abs=0.04)


def test_the_calendar_is_the_mean_of_the_woods_where_they_lie_over_one_another() -> None:
    held = calendar(PAGE, (0, 60))
    old, young = (engine._indices(widths) for widths in grow(PAGE)[1::-1])
    assert len(held) == 180 - 4
    assert held[:60] == young[:60]
    assert held[60:116] == pytest.approx([(a + b) / 2 for a, b in zip(young[60:], old, strict=False)])
    assert held[116:] == old[56:]


def test_the_tail_is_students() -> None:
    # One degree of freedom is Cauchy's distribution, two have a closed form.
    for t in (-2.0, 0.0, 0.7, 3.5):
        assert tail(t, 1) == pytest.approx(0.5 - math.atan(t) / math.pi, rel=1e-9)
        assert tail(t, 2) == pytest.approx(0.5 - t / (2 * math.sqrt(2 + t * t)), rel=1e-9)


def test_the_ties_between_neighbouring_years_are_the_filters() -> None:
    weights = [-0.2, -0.2, 0.8, -0.2, -0.2]
    own = sum(w * w for w in weights)
    ties = [sum(a * b for a, b in zip(weights, weights[k:], strict=False)) / own for k in range(1, 5)]
    assert ties == pytest.approx([-0.3, -0.35, 0.1, 0.05])
    assert math.sqrt(1 + 2 * sum(tie * tie for tie in ties)) == pytest.approx(engine.SPREAD)
    assert f"{engine.SPREAD:.2f} {engine.SPREAD:.3f}" == "1.20 1.204"


def test_what_chance_does_is_what_the_text_says() -> None:
    one = tail(engine.NOTABLE_T / engine.SPREAD, 54)
    assert f"{100 * one:.2f} {100 * any_of(one, 91):.0f}" == "0.26 21"
    many = {t: 100 * any_of(tail(t / engine.SPREAD, 98), 12_000) for t in (5, 6)}
    assert f"{many[5]:.0f} {many[6]:.1f}" == "34 1.6"


def test_forests_without_a_common_weather_deceive_as_often_as_reckoned() -> None:
    seeds = range(1, 201)
    fooled = sum(max(match.t for match in scan(Setup(share_pct=0, seed=seed), (0,))) >= 3.5 for seed in seeds)
    # Three standard errors of 200 draws are 0.09.
    assert fooled / len(seeds) == pytest.approx(any_of(tail(3.5 / engine.SPREAD, 54), 91), abs=0.09)


@pytest.mark.parametrize(("overlap", "right"), [(60, 76), (30, 12), (90, 100)])
def test_following_the_best_place_gets_the_whole_chain_right_so_often(overlap: int, right: int) -> None:
    forests = [Setup(overlap=overlap, seed=seed) for seed in range(1, 101)]
    assert sum(_followed(s) == _truth(s) for s in forests) == right


def test_the_status_line_has_a_setting_for_each_of_its_cases() -> None:
    # The best place below 3.5; one of 3.5 and more that is not the best; and a chain that ends wrong.
    assert figures(Setup(seed=11), (0,), 0).best.t < 3.5
    second = sorted(match.t for match in scan(Setup(seed=6), (0,)))[-2]
    assert second >= 3.5
    assert _followed(Setup(seed=3)) == (0, 60, 120, 180, 268)


def test_a_chain_of_207_woods_would_reach_12460_years() -> None:
    def years(n: int) -> int:
        return PAGE.rings + (n - 1) * (PAGE.rings - PAGE.overlap)

    assert years(engine.WOODS) == 360
    assert years(206) < 12_460 <= years(207)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"rings": 59}, "60 to 160"),
        ({"rings": 161}, "60 to 160"),
        ({"rings": 100.5}, "whole number"),
        ({"overlap": 29}, "30 to 100"),
        ({"overlap": 101}, "30 to 100"),
        ({"rings": 100, "overlap": 81}, "20 or more below"),
        ({"share_pct": 91}, "0 to 90"),
        ({"share_pct": -1}, "0 to 90"),
        ({"seed": 0}, "1 to 999"),
        ({"seed": True}, "whole number"),
    ],
)
def test_it_refuses_what_lies_beyond_the_page(change: dict[str, int], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_woods_that_do_not_hang_together() -> None:
    for placed in ((), (1,), (0, 60, 120, 180, 240, 300)):
        with pytest.raises(ValueError, match="living tree"):
            calendar(PAGE, placed)
    for placed in ((0, 91), (0, -1)):
        with pytest.raises(ValueError, match="30 years or more"):
            calendar(PAGE, placed)
    with pytest.raises(ValueError, match="every wood is fixed"):
        scan(PAGE, _truth(PAGE))
    for lag in (-1, 91, 1.5):
        with pytest.raises(ValueError, match="positions tried"):
            figures(PAGE, (0,), lag)  # type: ignore[arg-type]


def test_the_checks_hold_and_have_the_values_the_texts_state() -> None:
    held = {r.key: r for r in results("treerings")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["slope", "spread", "right", "oldest"]
    assert {key: f"{r.measured:.2f}" for key, r in held.items()} == {
        "table": "0.05",
        "hundred": "99.41",
        "slope": "5.60",
        "spread": "1.20",
        "right": "5.38",
        "oldest": "1666.00",
    }
    assert f"{held['right'].expected:.2f}" == "5.51"


#: What the page tells beside the check cases, verbatim: Miles and Bridge, "The Tree-Ring Dating of the South Door and Chest at the Church
#: of St Peter, Laneham" (Oxford Dendrochronology Laboratory, report 2018/25); Wikipedia, "Dendrochronology"; Reinig and others,
#: Quaternary Science Reviews 186 (2018) 215, the abstract; Baillie and Pilcher (1973), Figure 1.
OXFORD = (
    "Generally, t-values over 3.5 should be considered to be significant, although in reality it is common to find demonstrably spurious "
    "t-values of 4 and 5 because more than one matching position is indicated. For this reason, dendrochronologists prefer to see some "
    "t-value ranges of 5, 6, or higher, and for these to be well replicated from different, independent chronologies"
)
# Of oak: "All timbers sampled were of oak (Quercus spp.)", says the report, and its section on sapwood is on European oaks.
SAPWOOD = "a 95% range of 12-45 rings is most appropriate for the northern counties of England"
HOHENHEIM = "A fully anchored and cross-matched chronology for oak and pine in central Europe extends back 12,460 years"
ZURICH = "253 newly discovered subfossil pine stumps from Zurich, Switzerland. The individual trees reveal ages of 41–506 years"
PROGRAM = "VALUES OF 'T' ARE SCANNED FOR ANY OVER A PRESET VALUE OF 3.5"


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    words = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]["treerings"]
    comma = code in ("es", "fr", "it", "hu")

    def has(text: str, *told: str) -> None:
        for figure in told:
            assert (figure.replace(".", ",") if comma else figure) in text, f"{code}: {figure}"

    thousands = "," if code in ("en", "zh") else "\u00a0"
    model, sweet = words["model"], words["sweet"]
    has(model["t"], "3.5", "1973")
    has(model["example"], "1965", "56", "0.61", "5.60", "0.33")
    has(model["chance"], "56", "3.5", "0.26", "91", "21", "34", "1.6")
    assert f"12{thousands}000" in model["chance"]
    has(model["forests"], "60", "76", "30", "12", "90")
    has(model["real"], "3.5", "4", "5", "6")
    has(model["felled"], "12", "45", "95")
    has(words["computed"]["student"], "1.20")
    has(sweet["long"], "360", "120", "60", "207")
    assert f"12{thousands}460" in sweet["long"]
    has(sweet["zurich"], "253", "41", "506")
    has(words["at"]["page"], str(engine.LAST_YEAR))
    has(words["play"]["lag_hint"], str(engine.LAST_YEAR), str(engine.LEAST))
    assert "3.5" in OXFORD and "3.5" in PROGRAM and "12-45" in SAPWOOD and "12,460" in HOHENHEIM and "41–506" in ZURICH
