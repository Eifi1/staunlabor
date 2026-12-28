"""How long is a minute: the presses against drawn ones, the scatter against counted steps added up, the study's numbers, the
visitor's own, and every figure the page's texts state."""

from __future__ import annotations

import json
import math
import random
from dataclasses import replace
from pathlib import Path
from statistics import fmean, stdev

import pytest

from staunlabor.domain.checks.oneminute import CASES
from staunlabor.domain.experiments import interval_sense as sense

PAGE = sense.Setup()
RIGHT = replace(PAGE, inner_s=60.0)
BUSY = replace(PAGE, inner_s=55.0)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"


def _percent(setup: sense.Setup) -> int:
    return round(100 * sense.figures(setup).near)


def test_a_fast_inner_clock_presses_early_and_judges_too_long() -> None:
    shown = sense.figures(PAGE)
    assert round(shown.press_s, 1) == 54.1 and shown.judged_s == pytest.approx(66.5)
    # Judging and pressing are counterparts: their product is the square of the time asked for.
    assert shown.press_s * shown.judged_s == pytest.approx(60**2)
    slow = sense.figures(BUSY)
    assert round(slow.press_s, 1) == 65.5 and slow.judged_s == pytest.approx(55)
    assert sense.figures(RIGHT).press_s == pytest.approx(60)


def test_the_study_s_numbers_and_when_its_people_would_have_pressed() -> None:
    # Polti et al.: 7, 6.5 and 7 s too much when only waiting; 29, 55 and 77 s with a memory task.
    assert [round(sense.STUDY[t][0] - t, 1) for t in (30, 60, 90)] == [7, 6.5, 7]
    assert [sense.STUDY[t][1] for t in (30, 60, 90)] == [29, 55, 77]
    # No fixed share: 74, 66.5 and 65 inner seconds in sixty.
    assert [round(60 * sense.STUDY[t][0] / t, 1) for t in (30, 60, 90)] == [74.0, 66.5, 64.7]
    minute = sense.studied(60)
    # The page writes 54 and 65.5; the 6 s left are what seems an extra.
    assert round(minute.waiting_s) == 54 and round(minute.busy_s, 1) == 65.5 and round(60 - minute.waiting_s) == 6
    assert minute.waiting_s == pytest.approx(sense.figures(PAGE).press_s)
    assert minute.busy_s == pytest.approx(sense.figures(BUSY).press_s)


def test_the_scatter_grows_with_the_time_guessed_and_with_its_root_counted() -> None:
    assert round(sense.figures(PAGE).scatter_s, 1) == 5.4
    assert round(sense.figures(replace(PAGE, way="count")).scatter_s, 1) == 0.7
    short, long = (sense.figures(replace(PAGE, target_s=t)).scatter_s for t in (30.0, 60.0))
    assert long == pytest.approx(2 * short)
    short, long = (sense.figures(replace(PAGE, target_s=t, way="count")).scatter_s for t in (30.0, 60.0))
    assert long == pytest.approx(math.sqrt(2) * short)


def test_counted_steps_added_up_one_by_one_scatter_as_the_model_says() -> None:
    luck = random.Random(60)
    step = 60 / PAGE.inner_s
    runs = [math.fsum(luck.gauss(step, 0.1 * step) for _ in range(60)) for _ in range(20_000)]
    shown = sense.figures(replace(PAGE, way="count"))
    assert fmean(runs) == pytest.approx(shown.press_s, rel=1e-3)
    assert stdev(runs) == pytest.approx(shown.scatter_s, rel=0.03)
    assert sum(54 <= r <= 66 for r in runs) / len(runs) == pytest.approx(shown.near, abs=0.015)


@pytest.mark.parametrize("setup", [PAGE, RIGHT, BUSY, replace(PAGE, spread_pct=20.0), replace(PAGE, inner_s=45.0)])
def test_the_share_near_is_that_of_drawn_presses(setup: sense.Setup) -> None:
    luck = random.Random(1)
    shown = sense.figures(setup)
    drawn = [luck.gauss(shown.press_s, shown.scatter_s) for _ in range(40_000)]
    assert sum(54 <= d <= 66 for d in drawn) / len(drawn) == pytest.approx(shown.near, abs=0.01)
    # "Two presses in three" lie within one scatter.
    assert sum(abs(d - shown.press_s) <= shown.scatter_s for d in drawn) / len(drawn) == pytest.approx(2 / 3, abs=0.025)


def test_counting_makes_surer_not_right() -> None:
    assert _percent(PAGE) == 50 and _percent(replace(PAGE, way="count")) == 58
    assert _percent(RIGHT) == 68 and 0.999 < sense.figures(replace(RIGHT, way="count")).near < 1
    # A clock farther off: guessing sometimes hits, counting never does.
    assert _percent(replace(PAGE, inner_s=75.0)) == 11
    assert sense.figures(replace(PAGE, inner_s=75.0, way="count")).near < 1e-9


def test_the_visitor_s_presses_give_his_own_pace() -> None:
    # The page's example: 50 s for a minute is 72 inner seconds in sixty.
    assert sense.own(60, [50.0]).inner_s == pytest.approx(72)
    both = sense.own(60, [50.0, 70.0])
    assert both.mean_s == pytest.approx(60) and both.inner_s == pytest.approx(60)
    # And it leads back to the press.
    assert sense.figures(replace(PAGE, inner_s=sense.own(60, [52.0]).inner_s)).press_s == pytest.approx(52)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"target_s": 9.0}, "10 to 180 s"),
        ({"target_s": math.nan}, "10 to 180 s"),
        ({"inner_s": 76.0}, "45 to 75 inner seconds"),
        ({"spread_pct": 0.0}, "2 to 20 per cent"),
        ({"way": "sing"}, "guessed or counted"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        sense.figures(replace(PAGE, **change))  # type: ignore[arg-type]


def test_presses_that_cannot_be_are_refused() -> None:
    with pytest.raises(ValueError, match="30, 60 and 90 s"):
        sense.studied(45)
    with pytest.raises(ValueError, match="10 to 180 s"):
        sense.own(5, [5.0])
    for pressed in ([], [0.0], [241.0], [math.inf]):
        with pytest.raises(ValueError, match="at least one press"):
            sense.own(60, pressed)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_every_check_holds(case) -> None:  # type: ignore[no-untyped-def]
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_texts_state_these_figures() -> None:
    """The German texts' figures, each asserted above or read from the study's sentences in ``checks/oneminute.py``."""
    words = json.loads((LOCALES / "exhibits/oneminute/de-CH.json").read_text(encoding="utf-8"))["experiments"][
        "oneminute"
    ]
    plain = json.dumps(words, ensure_ascii=False).replace("\u00a0", " ")
    for figure in (
        "Zählt sie 66.5 s in einer Minute, ist sie nach 54.1 s so weit",
        "im Mittel um 6.5 s zu lang (Standardfehler 2.7 s)",
        "mit Aufgabe waren es 55 s (2.2 s)",
        "Umrechnung in 54.1 und 65.5 s",
        "Bei einem Zehntel sind das hier 5.4 s",
        "Bei 60 gezählten Sekunden bleiben 0.7 s",
        "geschätzt 50 %, gezählt 58 %",
        "wären es 68 % und fast 100 %",
        "nach 50 s drückt, dessen innere Uhr zählte 72 s",
        "Nach 54 wirklichen Sekunden",
        "braucht sie 65.5 s für ihre 60",
        "bei 30, 60 und 90 s aber immer rund 7 s zu viel",
    ):
        assert figure in plain, figure
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    assert "SE = 2.66 s" in quotes and "SE = 2.18 s" in quotes
