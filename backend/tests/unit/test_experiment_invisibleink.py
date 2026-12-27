"""Writing that shows when warmed against its sources and against the page's sentences: every figure the page states is asserted here."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lemon_ink as engine

pytestmark = pytest.mark.unit

PAGE = engine.Sheet()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/invisibleink"
#: Wikipedia, "Ironing": "commonly done to a temperature of" 180 to 220 °C, "depending on the fabric".
IRONING_C = (180, 220)
#: US patent 4,820,307, example 10: "7% by weight of citric acid".
CITRIC_ACID_PERCENT = 7
#: The hours of the readings at 180 °C, and the ΔE there, read off Matsuo and others' figure 3.
HOURS = (1, 2, 3, 7, 24, 48, 120, 240, 288, 336)
READ = (4.8, 6.9, 8.8, 14.3, 29.5, 37.9, 48.3, 54.9, 57.1, 58.5)
#: The same at the other temperatures, a few each: °C, hours, ΔE.
OTHERS = (
    *(
        (150, 8, 3.5),
        (150, 24, 6.2),
        (150, 96, 14.3),
        (150, 192, 22.2),
        (150, 384, 32.5),
        (150, 960, 41.5),
        (150, 2768, 53.7),
    ),
    *((120, 64, 1.7), (120, 320, 3.5), (120, 1536, 13.8), (120, 3096, 22.1), (120, 7680, 32.8)),
    *((90, 1560, 2.1), (90, 6144, 5.7), (90, 15580, 13.8)),
)


def paper(celsius: float, hours: float) -> float:
    return engine.browning(engine.Sheet(celsius, 1.0, 3600.0 * hours), False)


def white_to(lab: engine.Lab) -> float:
    return math.dist(lab, engine.STAGES[0])


def test_at_180_degrees_the_juice_turns_after_46_seconds_and_the_paper_after_76_minutes():
    f = engine.figures(PAGE)
    assert (PAGE.temperature_c, PAGE.head_start, engine.SEEN) == (180.0, 100.0, 5.0)
    assert f"{f.ink_turns_s:.0f}" == "46" and f"{f.paper_turns_s / 60:.0f}" == "76"
    assert f"{f.ink_then:.0f}" == "49"
    assert engine.browning(replace(PAGE, seconds=f.ink_turns_s), True) == pytest.approx(5.0)
    assert engine.browning(replace(PAGE, seconds=f.paper_turns_s), False) == pytest.approx(5.0)
    assert engine.browning(replace(PAGE, seconds=f.paper_turns_s), True) == pytest.approx(f.ink_then)


def test_heat_moves_both_moments_alike_and_leaves_the_head_start():
    hot, mild = (engine.figures(engine.Sheet(c)) for c in (220.0, 120.0))
    assert f"{hot.ink_turns_s:.1f}" == "3.5" and f"{hot.paper_turns_s / 60:.1f}" == "5.8"
    assert f"{mild.ink_turns_s / 3600:.1f}" == "1.6" and f"{mild.paper_turns_s / 86400:.1f}" == "6.8"
    for f in (hot, mild, engine.figures(PAGE)):
        assert f.paper_turns_s / f.ink_turns_s == pytest.approx(100)
        assert f.ink_then == pytest.approx(engine.figures(PAGE).ink_then)


def test_the_ink_keeps_pace_with_the_paper_57_degrees_cooler():
    f = engine.figures(PAGE)
    assert f"{f.matching_c:.0f}" == "123" and f"{180 - f.matching_c:.0f}" == "57"
    cooler = engine.Sheet(f.matching_c, 100.0, 86400.0)
    assert engine.browning(cooler, True) == pytest.approx(paper(180, 24))


def test_plain_water_writes_nothing():
    f = engine.figures(engine.Sheet(180.0, 1.0, 36000.0))
    assert f.ink_delta == f.paper_delta and f.apart == 0 and f.ink_turns_s == f.paper_turns_s
    assert f.matching_c == pytest.approx(180) and f.ink_then == pytest.approx(5)


def test_the_writing_stands_out_for_a_while_and_is_lost_at_the_end():
    apart = {s: engine.figures(replace(PAGE, seconds=s)).apart for s in (1.0, 60.0, 4581.0, 1e6, 1e7)}
    assert apart[1.0] < 5 < apart[60.0] < apart[4581.0]
    assert apart[1e6] < 5 and apart[1e7] == 0


def test_the_curve_meets_the_ten_readings_at_180_degrees_within_one_and_the_stages_are_their_colours():
    assert max(abs(paper(180, h) - e) for h, e in zip(HOURS, READ, strict=True)) < 1.05
    ends = [white_to(lab) for lab in engine.STAGES[1:]]
    assert ends == sorted(ends) and f"{ends[-1]:.0f}" == "59"
    assert max(abs(end - e) for end, e in zip(ends, READ, strict=True)) < 0.7


def test_at_the_other_temperatures_the_curve_runs_ahead_by_up_to_eight():
    apart = [paper(c, h) - e for c, h, e in OTHERS]
    assert min(apart) > -0.5 and f"{max(apart):.0f}" == "8"
    # The worst is at 120 °C; at 150 it stays within five or so.
    assert max(paper(c, h) - e for c, h, e in OTHERS if c == 150) < 5.3


def test_ten_degrees_more_halve_the_time_at_180_and_do_more_at_90():
    turns = {c: engine.figures(engine.Sheet(c)).paper_turns_s for c in (90.0, 100.0, 180.0, 190.0)}
    assert f"{turns[180.0] / turns[190.0]:.2f}" == "1.99" and f"{turns[90.0] / turns[100.0]:.1f}" == "2.9"


def test_five_minutes_in_an_oven_are_enough_for_the_juice():
    five = replace(PAGE, seconds=300.0)
    assert f"{engine.browning(five, True):.0f}" == "17" and f"{engine.browning(five, False):.1f}" == "0.7"


def test_a_colour_lies_as_far_from_white_as_it_says_at_the_readings_and_ends_with_the_last():
    assert engine.colour(0) == engine.STAGES[0]
    for lab in engine.STAGES[1:]:
        assert engine.colour(white_to(lab)) == pytest.approx(lab)
    assert engine.colour(60) == engine.colour(1000) == engine.STAGES[-1]
    assert white_to(engine.colour(4.0)) == pytest.approx(4.0)
    with pytest.raises(ValueError, match="naught or more"):
        engine.colour(math.nan)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"temperature_c": 80.0}, "90 to 230"),
        ({"head_start": 0.5}, "1 to 1000"),
        ({"seconds": -1.0}, "0 to 100000000"),
        ({"seconds": math.nan}, "0 to 100000000"),
    ],
)
def test_the_engine_refuses_what_no_sheet_can_be(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_every_language_names_the_iron_s_heat_and_the_cloth_s_acid():
    paths = sorted(LOCALES.glob("*.json"))
    assert len(paths) == 7
    for path in paths:
        words = json.loads(path.read_text(encoding="utf-8"))["experiments"]["invisibleink"]
        hint = words["play"]["temperature_hint"].replace("\u00a0", " ")
        assert str(IRONING_C[0]) in hint and f"{IRONING_C[1]} °C" in hint, path.stem
        cloth = words["model"]["hundred"].replace("\u00a0", "").replace(" ", "")
        assert f"{CITRIC_ACID_PERCENT}%" in cloth, path.stem


def test_the_six_checks_hold_and_give_the_figures_their_words_state():
    found = {r.key: r for r in results("invisibleink")}
    assert list(found) == ["day", "cooler", "ten", "cloth", "turns", "matching"]
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    shown = {"day": "28.7", "cooler": "35.3", "cloth": "44.3", "turns": "45.8", "matching": "122.8"}
    assert {key: f"{found[key].measured:.1f}" for key in shown} == shown
    assert f"{found['ten'].measured:.2f}" == "1.99"


def test_the_cloth_s_whiteness_is_the_paper_s_after_some_three_hours_and_would_make_the_head_start_112():
    from staunlabor.domain.checks.invisibleink import _whiteness

    def white(hours: float) -> float:
        return _whiteness(engine.colour(paper(180, hours)))

    assert f"{_whiteness(engine.STAGES[0]):.0f}" == "85"
    assert white(2.7) > 41 > white(2.9)
    assert white(112 * 90 / 3600) > 41 > white(113 * 90 / 3600)
