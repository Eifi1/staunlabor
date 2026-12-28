"""As many males as females: the herd's course from every side, its balance over many herds, the shares of one generation, the wasps in a fig
against a search for the best answer, and every figure the page's texts state."""

from __future__ import annotations

import json
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks.evensexes import CASES
from staunlabor.domain.experiments import fisher_sex_ratio as sexes

PAGE = sexes.Setup()
#: "One study" on fruit flies: Carvalho and others, Genetics 148, 719 (1998), https://doi.org/10.1093/genetics/148.2.719, abstract.
FLIES = "the experimental populations evolved from 16% of males to 32% of males in 49 generations and would take 330 generations (29 years) to reach 49%"
#: Wikipedia, "Northern elephant seal".
SEALS = "a high-ranking bull can have a harem of 30–100 cows"
#: Greeff and Kjellberg 2022, on fig wasps that lay alone.
WASPS = "mean for 39 species = 0.12"
#: The same, on two mothers in a fig, against the formula.
TWO_MOTHERS = "16 out of 24 species were lower"


def _text(*keys: str) -> str:
    path = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/evensexes/en.json"
    here = json.loads(path.read_text(encoding="utf-8"))["experiments"]["evensexes"]
    for key in keys:
        here = here[key]
    return here.replace("\u00a0", " ")


def _late(setup: sexes.Setup, herds: int) -> float:
    """The share of males over the last hundred generations, %, the mean of so many herds."""
    return sum(sum(sexes.course(replace(setup, seed=seed))[-100:]) for seed in range(herds)) / herds


def test_the_page_begins_with_one_male_in_five_and_the_same_seed_brings_the_same_herd() -> None:
    course = sexes.course(PAGE)
    assert course[0] == 0.2 and len(course) == sexes.GENERATIONS + 1 == 201
    assert course == sexes.course(PAGE) != sexes.course(replace(PAGE, seed=1))


@pytest.mark.parametrize("start", [5, 95])
def test_the_share_goes_to_a_half_from_both_sides(start: int) -> None:
    course = sexes.course(replace(PAGE, start_pct=start, fathers_pct=100))
    assert abs(course[0] - start / 100) < 0.03
    assert abs(sum(course[-100:]) / 100 - 0.5) < 0.03


def test_few_fathers_do_not_move_the_balance_but_make_the_share_sway() -> None:
    assert _late(replace(PAGE, fathers_pct=100), 4) == pytest.approx(50, abs=1.5)
    assert _late(replace(PAGE, fathers_pct=2), 4) == pytest.approx(50, abs=4)

    def sway(fathers_pct: int) -> float:
        late = [
            100 * x for seed in range(3) for x in sexes.course(replace(PAGE, fathers_pct=fathers_pct, seed=seed))[-100:]
        ]
        return (sum((x - 50) ** 2 for x in late) / len(late)) ** 0.5

    assert sway(2) > 1.5 * sway(100)


def test_the_pace_hangs_on_the_change_and_the_balance_does_not(monkeypatch: pytest.MonkeyPatch) -> None:
    fast = sexes.course(replace(PAGE, fathers_pct=100))
    monkeypatch.setattr(sexes, "CHANGE", 0.05)
    slow = sexes.course(replace(PAGE, fathers_pct=100))
    assert sum(slow[:40]) < sum(fast[:40]) - 1
    assert sum(slow[-100:]) == pytest.approx(50, abs=2)


@pytest.mark.parametrize("cost", [0.5, 2.0, 3.0])
def test_dear_sons_become_fewer_until_both_sexes_cost_the_same_in_all(cost: float) -> None:
    balance = sexes.prospects(0.5, cost, 100).balance
    assert balance * cost == pytest.approx(1 - balance)
    assert _late(sexes.Setup(50, cost, 100), 3) == pytest.approx(100 * balance, abs=2)
    assert sexes.prospects(balance, cost, 100).worth == pytest.approx(1)


@pytest.mark.parametrize("males", [0.05, 0.2, 0.5, 0.9])
@pytest.mark.parametrize("fathers_pct", [2, 10, 100])
def test_the_males_together_have_as_many_young_as_the_females_together(males: float, fathers_pct: int) -> None:
    p = sexes.prospects(males, 1.0, fathers_pct)
    assert males * p.son == pytest.approx((1 - males) * p.daughter) == pytest.approx(1)
    assert males * fathers_pct / 100 * p.father == pytest.approx(1)
    assert (p.worth > 1) == (males < 0.5) or males == 0.5


def _young(own: float, other: float, mothers: int) -> float:
    """A wasp's daughters and the daughters her sons beget in the fig, both sexes worth the same: what the formula's second factor corrects."""
    sons = own + (mothers - 1) * other
    return (1 - own) + own / sons * ((1 - own) + (mothers - 1) * (1 - other))


@pytest.mark.parametrize("mothers", [2, 5, 20])
def test_no_other_share_of_sons_beats_the_one_in_the_fig(mothers: int) -> None:
    correction = (4 * mothers - 2) / (4 * mothers - 1)
    best = sexes.fig_share(mothers) / correction
    assert best == pytest.approx((mothers - 1) / (2 * mothers))
    assert max(range(1, 1000), key=lambda s: _young(s / 1000, best, mothers)) == pytest.approx(1000 * best, abs=1)


def test_the_texts_figures() -> None:
    few = sexes.prospects(0.2, 1.0, 10)
    assert (few.son, few.father, few.daughter) == pytest.approx((5, 50, 1.25))
    assert few.worth == pytest.approx(4) and few.growth == pytest.approx(1.6)
    answer = _text("sweet", "answer")
    for figure in ("20 males", "80 females", "5 each", "1.25 each"):
        assert figure in answer
    assert "50 young" in _text("sweet", "harem") and "nine out of ten" in _text("sweet", "harem")
    assert "1.6 times" in _text("sweet", "herd")
    assert _text("model", "cost").count("33 %") == 1 and round(100 * sexes.prospects(0.5, 2, 1).balance) == 33
    assert (
        sexes.HERD == 1000
        and "1000 young" in _text("computed", "herd")
        and "200 generations" in _text("computed", "herd")
    )
    assert sexes.CHANGE == 0.08 and "8 percentage points" in _text("computed", "pace")
    assert sexes.EDGE == 0.02 and "2 and 98 %" in _text("computed", "pace")
    assert round(100 * sexes.fig_share(2), 1) == 21.4 and "3 in 14" in _text("model", "fig")
    assert "without it 1 in 4" in _text("model", "fig") and (2 - 1) / (2 * 2) == 1 / 4
    assert sexes.fig_share(2) == pytest.approx(3 / 14) and sexes.fig_share(1) == 0


def test_the_sources_figures_are_theirs() -> None:
    numbers = re.findall(r"\d+", FLIES)
    assert numbers == ["16", "32", "49", "330", "29", "49"]
    assert re.findall(r"\d+", _text("sweet", "flies")) == ["1998", "16", "32", "49", "330"]
    assert re.findall(r"\d+", SEALS) == re.findall(r"\d+", _text("sweet", "harem"))[:2] == ["30", "100"]
    assert WASPS.endswith("0.12") and "39 species" in _text("model", "wasps") and "12 in 100" in _text("model", "wasps")
    assert re.findall(r"\d+", TWO_MOTHERS) == ["16", "24"] and "16 of 24 species" in _text("model", "wasps")


def test_the_share_crosses_from_16_to_32_percent_sooner_here_than_among_the_flies() -> None:
    first = [
        next(n for n, share in enumerate(sexes.course(sexes.Setup(16, 1.0, 100, seed))) if share >= 0.32)
        for seed in range(6)
    ]
    assert max(first) < 49 and "faster" in _text("computed", "pace")


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "change",
    [
        {"start_pct": 4},
        {"start_pct": 96},
        {"start_pct": 20.5},
        {"cost": 0.4},
        {"cost": 3.1},
        {"cost": float("nan")},
        {"fathers_pct": 1},
        {"fathers_pct": 101},
        {"seed": -1},
        {"seed": 2**32},
    ],
)
def test_it_refuses_what_is_no_herd(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


@pytest.mark.parametrize("males", [0, 1, float("nan")])
def test_it_refuses_a_generation_of_one_sex(males: float) -> None:
    with pytest.raises(ValueError):
        sexes.prospects(males, 1.0, 10)
    with pytest.raises(ValueError):
        sexes.fig_share(0)
