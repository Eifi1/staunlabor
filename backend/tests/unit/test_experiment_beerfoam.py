"""Foam that falls by the clock: every figure the page's prose states, Leike's fits found again from his table, the two laws and
what lies beside them, the refusals and the checks."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import beerfoam as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import beer_foam as engine
from staunlabor.domain.experiments import beerfoam_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
#: Leike 2002, Table 1 and below eq. (5): the lifetimes and their errors, s, χ² of the law of halves and of the straight line.
LEIKE = {"erdinger": (276, 7, 11.1, 129), "augustiner": (124, 6, 12.5, 86), "budvar": (168, 4, 24.4, 161)}
#: His one preliminary measurement at 11 °C, Erdinger: the lifetime and its error, s.
COLD_S = (255, 14)
#: His mug's width, cm, the beer's temperature, °C, and the runs behind each beer's means; the year of his Ig Nobel Prize.
MUG_CM, BEER_C, YEAR = 7.2, 19, 2002
RUNS = {"erdinger": 7, "augustiner": 4, "budvar": 4}
COUNT = {4: "vier", 7: "sieben"}
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/beerfoam/de-CH.json"


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["beerfoam"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def _best(beer: str, law: str = "halves") -> engine.Figures:
    return beerfoam_figures(engine.Setup(beer=beer, law=law))


def _read(beer: str, second: int) -> float:
    return engine.BEERS[beer][0][engine.SECONDS.index(second)]


def _chance(misfit: float) -> float:
    """How often χ² with 13 free readings comes out this large or larger, by Simpson's rule over its density."""
    steps, end = 20_000, misfit + 200
    width = (end - misfit) / steps

    def density(z: float) -> float:
        return z**5.5 * math.exp(-z / 2) / (2**6.5 * math.gamma(6.5))

    inner = sum((4 if i % 2 else 2) * density(misfit + i * width) for i in range(1, steps))
    return width / 3 * (density(misfit) + inner + density(end))


@pytest.mark.parametrize("beer", LEIKE)
def test_the_search_finds_leike_s_own_lifetimes_and_misfits_from_his_table(beer: str):
    lifetime, error, halves, line = LEIKE[beer]
    f = _best(beer)
    # The Augustiner comes out at 123.2 where he prints 124, a fraction of his error of 6.
    assert abs(f.best_half_s / math.log(2) - lifetime) < 0.15 * error
    assert f"{f.best_misfit:.1f}" == f"{halves}"
    assert f"{_best(beer, 'same').best_misfit:.0f}" == f"{line}"


@pytest.mark.parametrize("law", engine.LAWS)
@pytest.mark.parametrize("beer", LEIKE)
def test_no_half_time_on_the_slider_fits_better_than_the_one_found(beer: str, law: str):
    best = engine.best_half_s(beer, law)
    walked = min((engine.misfit(beer, law, half / 10), half / 10) for half in range(400, 3001))
    assert abs(walked[1] - best) <= 0.06
    assert engine.misfit(beer, law, best) <= walked[0]


def test_half_is_gone_after_191_116_and_85_seconds():
    assert [round(_best(beer).best_half_s) for beer in ("erdinger", "budvar", "augustiner")] == [191, 116, 85]
    assert [round(_best(beer, "same").best_half_s) for beer in ("erdinger", "budvar")] == [207, 133]
    assert engine.Setup("erdinger", "halves", 191.0, 0.0) == PAGE


def test_after_six_minutes_5_2_of_17_centimetres_are_left_and_of_14_only_0_9_and_0_7():
    assert [_read(beer, 0) for beer in ("erdinger", "budvar", "augustiner")] == [17.0, 14.0, 14.0]
    assert [_read(beer, 360) for beer in ("erdinger", "budvar", "augustiner")] == [5.2, 0.9, 0.7]
    assert len(engine.SECONDS) == 15 and engine.SECONDS[-1] == 6 * 60


def test_the_sentences_have_leike_s_mug_his_runs_and_his_prize():
    measured, answer = said("model.measured"), said("sweet.answer")
    assert f"{MUG_CM} cm Durchmesser" in measured and f"in sechs Minuten {len(engine.SECONDS)}-mal" in measured
    assert f"aus {COUNT[RUNS['erdinger']]} Versuchen" in measured
    assert RUNS["augustiner"] == RUNS["budvar"] and f"aus je {COUNT[RUNS['budvar']]}." in measured
    assert f"bei {BEER_C} °C" in answer and f"{YEAR} den Ig-Nobelpreis" in said("at.guess")
    halves = {beer: f"{_best(beer).best_half_s:.0f}" for beer in LEIKE}
    assert f"rund {halves['erdinger']} Sekunden" in answer
    assert f"{halves['budvar']} beim Budweiser Budvar und {halves['augustiner']} beim Augustiner" in answer
    assert "von 17 cm noch 5.2 da, von je 14 cm noch 0.9 und 0.7" in answer
    assert f"gab beim Erdinger {COLD_S[0]} statt {LEIKE['erdinger'][0]} s" in said("computed.left_out")


def test_the_budvar_halves_twice_by_the_clock_and_then_falls_faster():
    assert [_read("budvar", t) for t in (0, 120, 240)] == [14.0, 7.0, 3.5]
    assert 3.5 / 2 == 1.75
    assert engine.BEERS["budvar"][1][-1] == 0.4
    assert 1.75 - _read("budvar", 360) > 2 * 0.4


def test_the_law_of_halves_leaves_a_half_a_quarter_and_37_percent_after_the_lifetime():
    s = replace(PAGE, half_s=100.0)
    assert [engine.height_cm(s, t) / 17.0 for t in (0.0, 100.0, 200.0, 300.0)] == [1.0, 0.5, 0.25, 0.125]
    f = beerfoam_figures(replace(s, time_s=100 / math.log(2)))
    assert f.lifetime_s == pytest.approx(100 / math.log(2))
    assert f"{100 * f.left:.0f}" == "37"


def test_every_second_the_same_share_goes_or_the_same_amount():
    halves, same = PAGE, replace(PAGE, law="same")
    share = {round(engine.height_cm(halves, t + 1) / engine.height_cm(halves, t), 12) for t in range(0, 359, 20)}
    amount = {round(engine.height_cm(same, t) - engine.height_cm(same, t + 1), 12) for t in range(0, 359, 20)}
    assert len(share) == len(amount) == 1


def test_the_straight_line_has_nothing_left_after_twice_the_half_time_and_stays_there():
    s = replace(PAGE, law="same", half_s=100.0)
    assert engine.height_cm(s, 100.0) == 8.5
    assert [engine.height_cm(s, t) for t in (200.0, 201.0, 360.0)] == [0.0, 0.0, 0.0]


def test_a_good_misfit_lies_between_8_and_18_and_the_budvar_s_comes_by_chance_in_3_percent():
    spread = math.sqrt(2 * engine.FREE)
    assert engine.FREE == len(engine.SECONDS) - 1 - 1 == 13
    assert (f"{13 - spread:.0f}", f"{13 + spread:.0f}") == ("8", "18")
    assert f"{100 * _chance(_best('budvar').best_misfit):.0f}" == "3"
    assert _chance(_best("augustiner", "same").best_misfit) < 1e-11
    assert [_best(beer).best_misfit <= 13 + spread for beer in LEIKE] == [True, True, False]


def test_a_curve_is_said_to_fit_up_to_that_and_no_further():
    assert beerfoam_figures(PAGE).fits
    assert not beerfoam_figures(replace(PAGE, beer="augustiner")).fits
    assert not beerfoam_figures(engine.Setup("budvar", "halves", 116.0)).fits
    assert beerfoam_figures(engine.Setup("augustiner", "halves", 87.0)).fits
    # On no beer does the straight line fit, whatever the slider says.
    assert not any(
        beerfoam_figures(engine.Setup(beer, "same", float(half))).fits for beer in LEIKE for half in range(40, 301)
    )


def test_the_erdinger_s_first_nine_readings_lie_below_the_best_curve_and_the_last_five_above():
    s = replace(PAGE, half_s=engine.best_half_s("erdinger", "halves"))
    below = [_read("erdinger", t) < engine.height_cm(s, t) for t in engine.SECONDS[1:]]
    assert below == [True] * 9 + [False] * 5


def test_the_cold_erdinger_s_lifetime_lies_within_two_of_its_errors():
    assert COLD_S == (255, 14)
    assert LEIKE["erdinger"][0] - COLD_S[0] < 2 * COLD_S[1]


def test_the_figures_the_page_test_reads():
    def misfit(beer: str, law: str, half: float) -> str:
        return f"{beerfoam_figures(engine.Setup(beer, law, half)).misfit:.1f}"

    assert misfit("erdinger", "halves", 191.0) == "11.1"
    assert misfit("augustiner", "halves", 191.0) == "283.6"
    assert misfit("augustiner", "halves", 85.0) == "12.5"
    assert misfit("augustiner", "halves", 87.0) == "12.7"
    assert misfit("budvar", "halves", 116.0) == "24.4"
    assert misfit("budvar", "same", 133.0) == "160.7"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"beer": "stout"}, "three measured"),
        ({"law": "none"}, "halves or same"),
        ({"half_s": 39.0}, "40 to 300 seconds"),
        ({"half_s": math.nan}, "40 to 300 seconds"),
        ({"time_s": 361.0}, "0 to 360 seconds"),
        ({"time_s": -1.0}, "0 to 360 seconds"),
    ],
)
def test_what_was_not_measured_is_refused(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        beerfoam_figures(replace(PAGE, **change))


def test_the_checks_hold():
    found = {r.key: r for r in results("beerfoam")}
    assert list(found) == [case.key for case in checks.CASES]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["six_minutes", "line_height"]
    assert f"{found['budvar'].measured:.1f}" == "167.6"
    assert f"{found['six_minutes'].measured:.2f}" == "4.60"
    assert f"{found['line_height'].measured:.2f}" == "3.47"
    assert engine.BEERS["erdinger"][1][-1] == 0.5
    # The steps' own figures.
    assert (f"{191 / math.log(2):.1f}", f"{14 / 266:.4f}", f"{200 * 14 / 266:.2f}") == ("275.6", "0.0526", "10.53")
