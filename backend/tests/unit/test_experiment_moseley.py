"""The numbers of the elements: the engine against Moseley's tables and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: Moseley's own steps, the jumps at
the five spots, gold's number, the waves expected of the four empty places beside NIST's, the weights that do not tell; the
readings quoted from other sources; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import moseley_drift, moseley_strides
from staunlabor.domain.experiments import moseley_figures as figures
from staunlabor.domain.experiments import moseley_law as engine

pytestmark = pytest.mark.unit

PAGE = engine.Ladder()
RIGHT = engine.Ladder("43", "xray", 1, 1, 1, 1)
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/moseley/de-CH.json"

#: Moseley's printed steps (1914, tables I and II), by series and number.
PRINTED = {
    "K": {13: 12.05, 14: 13.04, 17: 16.00, 19: 17.98, 20: 19.00, 22: 20.99, 23: 21.96, 24: 22.98, 25: 23.99}
    | {26: 24.99, 27: 26.00, 28: 27.04, 29: 28.01, 30: 29.01, 39: 38.1, 40: 39.1, 41: 40.2, 42: 41.2, 44: 43.6}
    | {46: 45.6, 47: 46.6},
    "L": {40: 32.8, 41: 33.8, 42: 34.8, 44: 36.7, 45: 37.7, 46: 38.7, 47: 39.6, 50: 42.6, 51: 43.6, 57: 49.5}
    | {58: 50.6, 59: 51.5, 60: 52.5, 62: 54.5, 63: 55.5, 64: 56.5, 66: 58.6, 68: 60.6, 73: 65.6, 74: 66.5}
    | {76: 68.5, 77: 69.6, 78: 70.6, 79: 71.4},
}
#: Lines measured today, pm (NIST, L3-M5): what Moseley's own at 60, 62 and 66 are held against.
TODAY_PM = {"Nd": 237.0526, "Sm": 219.9873, "Dy": 190.8839, "Ho": 184.5092}

#: Readings the page quotes and does not compute: Moseley 1914; Wikipedia, "Hafnium", "Rhenium", "Technetium", "Promethium".
QUOTED = {
    "at.steps": ("1913 und 1914",),
    # 1914, p. 711: by weight, "except in the cases of A, Co, and Te".
    "at.play": ("Nickel nach dem Gewicht vor Kobalt",),
    "model.readings": ("Argon, Kobalt und Tellur", "gegen das Gewicht"),
    "model.thulium": ("drei leere Plätze: 43, 61 und 75", "Auer von Welsbach"),
    "model.found": ("1923 in Kopenhagen", "Rhenium 1925", "1937 und 1945"),
    "play.status.found.43": ("1937",),
    "play.status.found.61": ("1945",),
    "play.status.found.72": ("1923",),
    "play.status.found.75": ("1925",),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["moseley"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def at(spot: str, empty: int, order: str = "xray") -> engine.MoseleyFigures:
    return figures(engine.Ladder(spot, order, empty, empty, empty, empty))


def test_the_waves_give_moseleys_own_steps():
    for series, printed in PRINTED.items():
        assert printed.keys() == engine.LINES_PM[series].keys()
        for number, steps in printed.items():
            found = engine.steps(series, engine.LINES_PM[series][number])
            # Molybdenum's K line alone is printed 0.15 above what its wave gives.
            assert found == pytest.approx(steps, abs=0.16 if (series, number) == ("K", 42) else 0.07)


def test_39_elements_were_measured():
    assert len(engine.LINES_PM["K"].keys() | engine.LINES_PM["L"].keys()) == 39
    assert "39 Elementen" in said("at.steps")


def test_iron_cobalt_and_nickel_stand_one_step_apart():
    found = {r.number: r.steps for r in at("cobalt", 0).rungs}
    assert [f"{found[n]:.2f}" for n in (26, 27, 28)] == ["24.99", "26.00", "27.04"]
    assert "24.99, 26.00 und 27.04" in said("model.readings")


def test_the_law_is_only_rough_silver_takes_off_less_than_one():
    assert f"{47 - engine.steps('K', engine.LINES_PM['K'][47]):.2f}" == "0.42" and "0.42" in said("model.law")
    k = [value for series, place, value in moseley_drift(RIGHT) if series == "K" and place <= 30]
    heavy = [value for series, _, value in moseley_drift(RIGHT) if series == "L"]
    assert max(abs(value - 1) for value in k) < 0.06
    assert max(abs(value - 7.4) for value in heavy) < 0.25


def test_as_the_page_starts_no_spot_is_right_and_gold_is_number_75():
    start = figures(PAGE)
    assert start.right == 0 and start.gold == 75
    assert "Fünf Stellen stimmen so nicht" in said("at.play")


def test_nickel_before_cobalt_sends_the_line_back():
    wrong, right = at("cobalt", 0, "weight"), at("cobalt", 0)
    assert wrong.jump == -right.jump and f"{right.jump:.2f}" == "1.04"
    assert wrong.needed < 0 and right.needed == 0
    assert [r.number for r in wrong.rungs] == [24, 25, 26, 28, 27, 29, 30]
    assert f"{engine.WEIGHTS[27]:.2f}" == "58.93" and f"{engine.WEIGHTS[28]:.2f}" == "58.69"
    assert "58.93, Nickel 58.69" in said("play.order_hint")


def test_the_line_jumps_a_step_more_than_is_counted_where_an_element_is_missing():
    jumps = {spot: at(spot, 0).jump for spot in ("43", "61", "72", "75")}
    assert {spot: f"{jump:.2f}" for spot, jump in jumps.items()} == {
        "43": "1.96",
        "61": "2.03",
        "72": "5.05",
        "75": "2.08",
    }
    assert "5.05 Stufen" in said("model.thulium")
    for spot in jumps:
        assert [at(spot, empty).needed for empty in (0, 1, 2)] == [1, 0, -1]


def test_a_line_lies_a_step_off_where_the_count_is_wrong_and_next_to_none_where_it_is_right():
    for spot in ("43", "61", "72", "75"):
        assert at(spot, 0).furthest > 0.9 and at(spot, 2).furthest > 0.9
        assert at(spot, 1).furthest < 0.2
    assert at("cobalt", 0, "weight").furthest > 1 and at("cobalt", 0).furthest < 0.1


def test_with_four_places_empty_all_is_right_and_gold_is_number_79():
    done = figures(RIGHT)
    assert done.right == 5 and done.gold == 79 and "Nummer 79" in said("play.status.all")
    assert all(rung.number in (rung.place, None) for spot in engine.SPOTS for rung in at(spot, 1).rungs)
    assert at("43", 1).rungs[3].number is None and at("43", 1).rungs[3].place == 43


def test_moseleys_own_count_filled_place_72_with_a_second_thulium():
    # Thulium twice, ytterbium, lutetium: the four places between erbium and tantalum. So three stayed empty.
    known = [rung.number for rung in at("72", 0).rungs if rung.steps is None]
    assert known == [69, 70, 71] and round(at("72", 0).jump) - 1 == len(known) + 1
    assert "Platz 72 in seiner Zählung besetzt" in said("model.thulium")


def test_the_waves_expected_are_within_six_tenths_of_a_percent_of_todays():
    for spot in ("43", "61", "72", "75"):
        found = at(spot, 1)
        assert abs(found.expected_pm / found.found_pm - 1) < 0.006
        assert at(spot, 0).expected_pm is None and at(spot, 2).found_pm is None
    hafnium = at("72", 1)
    assert f"{hafnium.expected_pm:.1f}" == "157.3" and f"{hafnium.found_pm:.1f}" == "157.0"
    for words in ("157.3 pm", "157.0 pm", "höchstens 0.6 %"):
        assert words in said("computed.compared")


def test_moseleys_own_waves_are_off_by_as_much():
    lines = engine.LINES_PM["L"]
    assert f"{100 * (lines[60] / TODAY_PM['Nd'] - 1):.1f}" == "0.5"
    assert f"{100 * (lines[62] / TODAY_PM['Sm'] - 1):.1f}" == "0.4"
    assert "0.5 und 0.4 % zu gross" in said("computed.compared")
    # The line he put down as holmium's is dysprosium's.
    assert abs(lines[66] / TODAY_PM["Dy"] - 1) < 0.003 and lines[66] / TODAY_PM["Ho"] - 1 > 0.03
    assert "Linie des Dysprosiums" in said("computed.left_out")


def test_the_weight_grows_unevenly_and_the_line_by_a_step():
    pairs = {number: (weight, line) for number, weight, line in moseley_strides()}
    assert [f"{pairs[n][0]:.2f}" for n in (27, 28, 29)] == ["3.09", "-0.24", "4.85"]
    lines = [line for _, line in pairs.values()]
    assert f"{min(lines):.2f}" == "0.97" and f"{max(lines):.2f}" == "1.04"
    for words in ("um 3.09", "um 4.85", "0.97 bis 1.04 Stufen"):
        assert words in said("sweet.weight")


def test_every_missing_place_lets_the_dots_fall_by_one():
    right, none = moseley_drift(RIGHT), moseley_drift(engine.Ladder("43", "xray"))
    fall = [a - b for (_, _, a), (_, _, b) in zip(right, none, strict=True)]
    assert fall[-1] == pytest.approx(4) and fall[0] == 0
    # The chart's frame, from −1 to 12 and from place 10 to 85, holds every count.
    for empty in (0, 2):
        for order in engine.ORDERS:
            for _, place, value in moseley_drift(engine.Ladder("43", order, empty, empty, empty, empty)):
                assert -1 < value < 12 and 10 < place < 85


def test_the_film_holds_every_line_and_its_words():
    for spot in engine.SPOTS:
        for empty in (0, 1, 2):
            for order in engine.ORDERS:
                rungs = at(spot, empty, order).rungs
                assert len(rungs) <= 8 and len({rung.place for rung in rungs}) == len(rungs)
                offs = [rung.steps - rungs[0].steps for rung in rungs if rung.steps is not None]
                assert min(offs) == 0 and max(offs) < 7.2


def test_rydbergs_frequency_and_number_as_the_legend_has_them():
    assert f"{299_792_458 * engine.RYDBERG_PER_M / 1e15:.2f}" == "3.29" and "3.29 · 10¹⁵ Hz" in said("symbols.nu0")
    assert round(engine.RYDBERG_PER_M) == 10_973_732 and "10 973 732" in said("symbols.R")


def test_the_sentences_quote_the_readings_as_the_sources_have_them():
    for key, readings in QUOTED.items():
        for reading in readings:
            assert reading in said(key), (key, reading)


def test_the_engine_refuses_what_no_row_is():
    for change, words in (
        ({"spot": "85"}, "the spot is one of"),
        ({"order": "name"}, "by weight or by xray"),
        ({"empty_43": 3}, "0 to 2 places"),
        ({"empty_75": -1}, "0 to 2 places"),
        ({"empty_61": math.nan}, "0 to 2 places"),
    ):
        with pytest.raises(ValueError, match=words):
            engine.Ladder(**change)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("moseley")}
    assert list(found) == ["iron", "cobalt", "copper", "samarium", "promethium", "hafnium"]
    for r in found.values():
        assert r.deviation <= r.tolerance and r.derived == (r.key == "copper"), r.key
    assert f"{100 * found['copper'].deviation:.2f}" == "0.05" and f"{found['copper'].expected:.2f}" == "154.98"
