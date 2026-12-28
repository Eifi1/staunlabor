"""The grid that goes dark (``grid_cascade.py``, the page ``blackout``): the flows against their own balance and against the study's
lemma for rings of other sizes worked out afresh, the rounds, the limits, the control room, every figure the page's words state, and
the refusals."""

from __future__ import annotations

import json
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import blackout as checks
from staunlabor.domain.experiments import grid_cascade as engine

PAGE = engine.Setup()
COUNTRY = [f"{a}{b}" for a, b, _km in engine.LINES["country"]]
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/blackout/de-CH.json"

#: The investigation report on 28 September 2003 (UCTE, April 2004), pages 4, 5, 27, 28: the lines' loads, the minutes allowed and
#: passed, the seconds to the separation, "the two and a half minutes of its island operation before the blackout", the cut in the import.
ITALY = {
    "first": 86,
    "second": 110,
    "allowed_min": 15,
    "tripped_min": 24,
    "apart_s": 12,
    "island_min": 2.5,
    "import_mw": 300,
}
#: Bernstein and others 2012: the study's grid "has 14,968 nodes (substations)".
NODES_OF_THE_STUDY = 14968
#: Its times of the two trips, s after 03:00.
TRIPS = (1 * 60 + 42, 25 * 60 + 21)


def line(name: str) -> int:
    return COUNTRY.index(name) + 1


def cut(name: str, **changes: object) -> engine.Setup:
    return replace(PAGE, cut=line(name), **changes)


def words(path: str) -> str:
    found = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["blackout"]
    for key in path.split("."):
        found = found[key]
    return found.replace("\u00a0", " ")


SETTINGS = [
    engine.Setup(grid=grid, rule=rule, use=use, reserve=reserve, cut=k, acts=acts)
    for grid in engine.NODES
    for rule in engine.RULES
    for use, reserve in ((1.0, 0.0), (1.0, 0.2), (0.73, 0.05), (0.3, 3.0), (1.0, 1.1))
    for k in range(len(engine.LINES[grid]) + 1)
    for acts in (False, True)
]


def test_every_step_balances_each_place_and_each_loop_whatever_the_setting() -> None:
    for s in SETTINGS:
        names = [node[0] for node in engine.NODES[s.grid]]
        for step in engine.run(s):
            left = list(step.power)
            for (a, b, _km), flow in zip(engine.LINES[s.grid], step.flows, strict=True):
                left[names.index(a)] -= flow
                left[names.index(b)] += flow
            assert max(map(abs, left)) < 1e-6
            # Along every line that is in, the angle falls by flow times length: walked over the lines, no place gets two angles.
            angle: dict[str, float] = {}
            for start in names:
                if start in angle:
                    continue
                angle[start], queue = 0.0, [start]
                while queue:
                    here = queue.pop()
                    for on, (a, b, km), flow in zip(step.up, engine.LINES[s.grid], step.flows, strict=True):
                        if on and here in (a, b):
                            there, drop = (b, flow * km) if here == a else (a, -flow * km)
                            if there in angle:
                                assert angle[there] == pytest.approx(angle[here] - drop, abs=1e-4)
                            else:
                                angle[there] = angle[here] - drop
                                queue.append(there)


def test_the_rounds_only_take_away_and_end_with_no_line_above_its_limit() -> None:
    for s in SETTINGS:
        steps = engine.run(s)
        limit = engine.limits(s.grid, s.rule, s.reserve)
        assert not steps[0].over and not steps[-1].over
        for before, after in pairwise(steps[1:]):
            assert {k for k, on in enumerate(before.up) if on} - set(before.over) == {
                k for k, on in enumerate(after.up) if on
            }
            assert all(abs(q) <= abs(p) + 1e-9 for p, q in zip(before.power, after.power, strict=True))
        assert all(abs(f) <= most * (1 + 1e-8) for f, most in zip(steps[-1].flows, limit, strict=True))
        f = engine.figures(s)
        assert 0 <= f.supplied <= 1 + 1e-12 and 0 <= f.shed < 1
        assert f.more == sum(len(step.over) for step in steps)
        assert f.rounds == sum(1 for step in steps if step.over)


def test_by_the_rule_no_single_failure_pulls_another_along() -> None:
    for grid in engine.NODES:
        for k in range(1, len(engine.LINES[grid]) + 1):
            f = engine.figures(engine.Setup(grid=grid, rule="rule", reserve=0.0, cut=k))
            assert (f.supplied, f.more, f.pulling) == (pytest.approx(1), 0, 0)


def test_the_control_room_takes_just_enough() -> None:
    for s in SETTINGS:
        if not s.acts or not s.cut:
            continue
        f = engine.figures(s)
        assert f.more == 0
        assert f.supplied == pytest.approx(1 - f.shed)
        if f.shed > 0:
            step = engine.run(s)[-1]
            limit = engine.limits(s.grid, s.rule, s.reserve)
            assert max(abs(q) / most for q, most in zip(step.flows, limit, strict=True)) == pytest.approx(1)


def test_only_consumption_against_reserve_counts_where_the_reserve_is_even() -> None:
    for k in range(1, 15):
        one = engine.figures(engine.Setup(use=0.8, reserve=0.2, cut=k))
        other = engine.figures(engine.Setup(use=1.0, reserve=0.5, cut=k))
        assert (one.supplied, one.more, one.rounds) == (pytest.approx(other.supplied), other.more, other.rounds)


def test_the_ring_follows_the_studys_lemma_on_every_line() -> None:
    m = 2
    flows = engine.run(engine.Setup(grid="ring", reserve=0.8, cut=1))[1].flows
    part = m / (2 * m + 0.5)
    want = {
        1: 2 * part,
        2: 1 - part,
        3: 1 - part,
        4: 1 - 2 * part,
        5: part,
        6: part,
        7: 1 - part,
        8: 1 - part,
        9: 1 - 2 * part,
    }
    # B's lines to E are its even ones, those to F the odd: E hangs on the tie from D.
    for k, share in want.items():
        assert abs(flows[k]) == pytest.approx(1000 * share), k


def test_the_words_at_the_exhibit_and_on_the_card() -> None:
    nodes = [node[3] for node in engine.NODES["country"]]
    assert sum(p > 0 for p in nodes) == 3 and sum(p < 0 for p in nodes) == 6 and len(COUNTRY) == 14
    assert "14 Leitungen" in words("at.grid")
    assert sum(p for p in nodes if p > 0) == 5100 and sum(nodes) == 0
    lengths = [km for _a, _b, km in engine.LINES["country"]]
    assert (min(lengths), max(lengths)) == (98, 132)
    assert "5100 MW" in words("computed.grid") and "98 bis 132 km" in words("computed.grid")
    assert engine.LEAST_MW == 100 and "100 MW" in words("model.left_out")
    # The card: 20 % reserve, dark everywhere after three rounds.
    f = engine.figures(cut("BE"))
    assert (PAGE.reserve, f.supplied, f.rounds, f.more) == (0.2, 0, 3, 10)
    assert engine.figures(PAGE).pulling == 13


def test_a_ring_line_without_load_is_built_for_the_least() -> None:
    assert engine.limits("ring", "even", 0.0)[4] == engine.LEAST_MW


def test_the_words_of_the_trick() -> None:
    k = line("BC") - 1
    own = engine.limits("country", "even", 0.0)[k]
    held = engine.limits("country", "rule", 0.0)[k]
    assert (round(own), round(held), round(held / own, 1)) == (610, 2200, 3.6)
    assert held == pytest.approx(abs(engine.run(engine.Setup(reserve=3.0, cut=line("CF")))[1].flows[k]))
    text = words("sweet.neighbour")
    assert "610 MW" in text and "2200 MW" in text and "3.6-mal" in text
    assert sum("C" in name for name in COUNTRY) == 2

    built, supplied = engine.by_chance("country", "rule", 0.0)
    assert (round(100 * built), supplied) == (98, pytest.approx(1))
    even = engine.by_chance("country", "even", 0.98)
    assert even[0] == pytest.approx(0.98) and round(100 * even[1]) == 83
    assert engine.figures(engine.Setup(reserve=0.98)).pulling == 5
    assert [engine.figures(engine.Setup(reserve=r)).pulling for r in (2.60, 2.61)] == [1, 0]
    text = words("sweet.spread")
    assert text.count("98 %") == 2 and "fünf der 14" in text and "83 %" in text and "261 %" in text


def test_two_failures_at_once_are_more_than_the_rule_covers() -> None:
    limit = engine.limits("country", "rule", 0.0)
    up = [name not in ("BC", "CF") for name in COUNTRY]
    step = engine._step("country", [node[3] for node in engine.NODES["country"]], up, limit)
    assert -sum(p for p in step.power if p < 0) == pytest.approx(2900)


def test_the_words_about_italy_and_the_control_room() -> None:
    text = words("sweet.italy")
    for figure in (
        f"{ITALY['first']} %",
        f"{ITALY['second']} %",
        f"{ITALY['allowed_min']} Minuten",
        f"{ITALY['tripped_min']} Minuten",
    ):
        assert figure in text
    assert f"{ITALY['apart_s']} Sekunden" in text
    assert ITALY["island_min"] == 2.5 and "zweieinhalb Minuten danach" in text
    assert round((TRIPS[1] - TRIPS[0]) / 60) == ITALY["tripped_min"]
    assert f"{NODES_OF_THE_STUDY:,} Knoten".replace(",", " ") in words("computed.sources")
    late = words("sweet.late")
    assert f"{ITALY['import_mw']} MW" in late
    f = engine.figures(cut("EH"))
    assert (round(100 * f.shed, 1), round(100 * f.supplied, 1)) == (0.1, 7.8)
    assert "0.1 %" in late and "7.8 %" in late
    assert engine.figures(cut("EH", acts=True)).more == 0


def test_the_page_tests_figures() -> None:
    f = engine.figures(cut("BC"))
    assert (round(100 * f.supplied, 1), f.more, f.rounds) == (4.5, 10, 4)
    # A fifth less consumption, and the same failure has no consequences.
    assert engine.figures(cut("BC", use=0.8)).more == 0
    assert engine.figures(cut("HI")).more == 0


def test_the_checks_hold() -> None:
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
        s = case.setting
        assert engine.Setup(s["grid"], s["rule"], s["use"], s["reserve"], s["cut"], s["acts"] == "yes")


def test_the_checks_words() -> None:
    twin = engine.run(engine.Setup(grid="ring", reserve=0.8, cut=1))
    assert round(twin[0].flows[1]) == 500 and round(twin[1].flows[1], 1) == 888.9 and not twin[1].over
    tie = engine.run(engine.Setup(grid="ring", rule="rule", reserve=0.0, cut=1))[1]
    assert abs(tie.flows[4]) / engine.limits("ring", "rule", 0.0)[4] == pytest.approx(1)
    assert round(100 * engine.figures(PAGE).fullest) == 83
    assert engine.limits("ring", "even", 0.2)[1] == pytest.approx(600)
    island = engine.figures(cut("CF", reserve=2.0))
    assert (round(100 * island.supplied, 1), island.more) == (56.9, 1)
    assert round(engine.limits("country", "even", 2.0)[line("BC") - 1] / 10) == 183


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"grid": "island"}, "no such grid"),
        ({"rule": "none"}, "no such rule"),
        ({"use": 0.29}, "30 to 100 percent"),
        ({"use": 1.01}, "30 to 100 percent"),
        ({"use": float("nan")}, "30 to 100 percent"),
        ({"reserve": -0.01}, "naught to 300"),
        ({"reserve": 3.01}, "naught to 300"),
        ({"cut": -1}, "one of the grid's"),
        ({"cut": 15}, "one of the grid's"),
        ({"grid": "ring", "cut": 11}, "one of the grid's"),
    ],
)
def test_it_refuses(change: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_only_one_line_darkens_the_whole_country_at_the_pages_start() -> None:
    dark = [name for name in COUNTRY if engine.figures(cut(name)).supplied == 0]
    assert dark == ["BE"]
