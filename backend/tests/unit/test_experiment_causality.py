"""Did it push: the engine against the study's tables, a fit made here again, a film stepped by hand, and every figure the page's sentences state.

The figures that come from papers the engine does not hold (Michotte's waits, the replication of 2025, the study of 2010) stand here with the
sentences they were read in, on 2026-12-28.
"""

from __future__ import annotations

import itertools
import json
import math
import random
import re
from collections.abc import Callable
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.causal_launch import (
    ANGLES_DEG,
    BALL_CM,
    FITS,
    GROUPS,
    JUDGED,
    SPEED_CM_S,
    WAITS_MS,
    WAY_CM,
    OwnLimit,
    Setup,
    figures,
    film_s,
    own_limit,
    places,
    share,
)

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/causality"

#: P. White, "Michotte's research on perceptual impressions of causality: a registered replication study", R. Soc. Open Sci. 2025, Experiment 4:
#: "even with a delay of 70 ms, reporting of the launching effect was reduced, and, with a delay of 154 ms, it did not occur … This 'delayed
#: launching' impression was the predominant response with delays around 98 ms." And of the replication: "Ratings of launching declined as far as a
#: delay of 66.7 ms but then dropped no further and remained around the middle of the scale even at the longest delay used here, 200.0 ms."
MICHOTTE = {"fewer": 70, "sticks": 98, "none": 154}
REPLICATION = {"falls_to": 66.7, "longest": 200.0}
#: B. Straube, A. Chatterjee, Front. Hum. Neurosci. 4:28 (2010): "mean = 51.03%, SD 16%; range 15.31-85.57%", "Time delay: causal mean = 66.87 ms".
OTHERS = {"mean": 51.03, "low": 15.31, "high": 85.57, "waited": 66.87}
#: Woods and others, Table 2, "Percent ± SE" at 0° and 100 ms: "78 ± 7", "47 ± 9", "52 ± 9", and the largest standard error among its 147; "A new group
#: of sixteen participants meeting the same criteria" each time.
ERRORS_AT_100_MS = {2: 7, 25: 9, 75: 9}
LARGEST_ERROR = 9
IN_A_GROUP = 16


def _text(key: str, code: str = "de-CH") -> str:
    node = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]
    for part in key.split("."):
        node = node[part]
    return node.replace("\u00a0", " ")


def _films(group: int) -> list[tuple[Setup, float]]:
    return [
        (Setup(wait, angle, group), JUDGED[group][i][k] / 100)
        for i, angle in enumerate(ANGLES_DEG)
        for k, wait in enumerate(WAITS_MS)
    ]


def _likelihood(numbers: tuple[float, float, float, float], group: int) -> float:
    floor, start, wait_ms, angle_deg = numbers
    total = 0.0
    for setup, judged in _films(group):
        p = floor + (1 - floor) / (1 + math.exp(setup.wait_ms / wait_ms + setup.angle_deg / angle_deg - start))
        total += judged * math.log(p) + (1 - judged) * math.log(1 - p)
    return total


@pytest.mark.parametrize("group", GROUPS)
def test_no_other_four_numbers_make_the_study_likelier(group: int):
    """A search from far off, by steps that shrink, ends at the engine's numbers as they are rounded."""
    best = (0.05, 1.0, 100.0, 40.0)
    steps = [0.05, 0.5, 30.0, 10.0]
    value = _likelihood(best, group)
    while max(steps) > 1e-6:
        moved = False
        for i in range(4):
            for sign in (1, -1):
                tried = tuple(n + sign * steps[i] * (i == j) for j, n in enumerate(best))
                if not 0 < tried[0] < 0.5 or min(tried[2:]) <= 1:
                    continue
                if (there := _likelihood(tried, group)) > value:
                    best, value, moved = tried, there, True
        if not moved:
            steps = [step / 2 for step in steps]
    fit = FITS[group]
    assert fit.floor == pytest.approx(best[0], abs=6e-4)
    assert fit.start == pytest.approx(best[1], abs=6e-3)
    assert fit.wait_ms == pytest.approx(best[2], abs=0.06)
    assert fit.angle_deg == pytest.approx(best[3], abs=0.06)


@pytest.mark.parametrize("group", GROUPS)
def test_the_share_falls_with_the_wait_and_with_the_angle_and_keeps_above_its_floor(group: int):
    for angle in ANGLES_DEG:
        shares = [share(Setup(wait, angle, group)) for wait in range(0, 271, 10)]
        assert all(a > b for a, b in itertools.pairwise(shares))
        assert min(shares) > FITS[group].floor
    for wait in WAITS_MS:
        shares = [share(Setup(wait, angle, group)) for angle in range(0, 61, 5)]
        assert all(a > b for a, b in itertools.pairwise(shares))


@pytest.mark.parametrize("group", GROUPS)
def test_at_the_limit_one_half_says_pushed_and_without_a_limit_it_is_always_less(group: int):
    for angle in range(0, 61, 5):
        shown = figures(Setup(0.0, angle, group))
        if shown.limit_ms is None:
            assert shown.share < 0.5
        else:
            assert share(Setup(shown.limit_ms, angle, group)) == pytest.approx(0.5, abs=1e-12)


def test_the_study_is_shown_only_where_it_showed_a_film():
    assert figures(Setup(100.0, 0.0, 2)).judged == 0.78
    assert figures(Setup(267.0, 60.0, 75)).judged == 0.06
    assert figures(Setup(133.0, 7.5, 25)).judged == 0.44
    assert figures(Setup(101.0, 0.0, 2)).judged is None
    assert figures(Setup(100.0, 37.5, 2)).judged is None


def test_the_film_has_one_ball_moving_at_a_time_at_the_studys_speed():
    s = Setup(133.0, 30.0, 2)
    assert film_s(s) == pytest.approx(1.133)
    assert places(s, -1.0) == places(s, 0.0)
    assert places(s, 0.0).blue_cm == -WAY_CM - BALL_CM
    touch = places(s, WAY_CM / SPEED_CM_S)
    assert touch.blue_cm == pytest.approx(-BALL_CM)
    assert (touch.red_cm, touch.red_up_cm) == (0.0, 0.0)
    assert places(s, 0.632) == touch
    now, then = places(s, 0.7), places(s, 0.8)
    assert now.blue_cm == then.blue_cm == touch.blue_cm
    assert math.dist((now.red_cm, now.red_up_cm), (then.red_cm, then.red_up_cm)) == pytest.approx(0.9)
    end = places(s, 5.0)
    assert math.hypot(end.red_cm, end.red_up_cm) == pytest.approx(WAY_CM)
    assert math.degrees(math.atan2(end.red_up_cm, end.red_cm)) == pytest.approx(30.0)


def test_a_red_ball_that_waits_is_behind_one_that_does_not():
    at_once, waits = places(Setup(0.0), 0.8), places(Setup(100.0), 0.8)
    assert at_once.red_cm - waits.red_cm == pytest.approx(figures(Setup(100.0)).behind_cm) == pytest.approx(0.9)


def test_the_readers_limit():
    # Seven answers that all fit: eight of the 128 ways seven tosses can fall have a limit without a contrary one.
    assert own_limit([(w, w < 120) for w in WAITS_MS]) == OwnLimit(100.0, 133.0, 7, 8 / 128, True)
    assert own_limit([(w, True) for w in WAITS_MS]) == OwnLimit(267.0, None, 7, 8 / 128, True)
    assert own_limit([(w, False) for w in WAITS_MS]) == OwnLimit(None, 0.0, 7, 8 / 128, True)
    # One contrary answer on each side: any of the three limits contradicts one.
    found = own_limit([(0.0, True), (33.0, False), (67.0, True), (100.0, False)])
    assert (found.above_ms, found.below_ms, found.fitting, found.clear) == (0.0, 100.0, 3, False)
    # As many for as against, whatever the wait: nothing to be read out of it.
    assert own_limit([(w, p) for w in WAITS_MS for p in (True, False)]) == OwnLimit(None, None, 7, 1.0, False)


def _run(judge: Callable[[float, int], bool]) -> list[tuple[float, bool]]:
    """The page's 21 films, three of every wait, judged."""
    return [(w, judge(w, k)) for w in WAITS_MS for k in range(3)]


@pytest.mark.parametrize("waits", [2, 4])
def test_how_far_a_coin_gets_is_right_against_every_way_the_tosses_can_fall(waits: int):
    shown = [w for w in WAITS_MS[:waits] for _ in range(2)]
    runs = [
        own_limit(list(zip(shown, tossed, strict=True)))
        for tossed in itertools.product((True, False), repeat=2 * waits)
    ]
    for run in runs:
        assert run.guessed == sum(other.fitting >= run.fitting for other in runs) / len(runs)


def test_answers_by_coin_toss_seldom_give_a_limit():
    rng = random.Random(2)
    runs = [own_limit(_run(lambda w, k: rng.random() < 0.5)) for _ in range(2000)]
    assert sum(run.clear for run in runs) / len(runs) == pytest.approx(0.082, abs=0.02)
    # Every limit told fits 16 answers or more, and every one that fits so many is told.
    assert all(run.clear == (run.fitting >= 16) for run in runs)


def test_answers_the_wrong_way_round_give_no_limit():
    found = own_limit(_run(lambda w, k: w > 120))
    assert (found.above_ms, found.below_ms, found.fitting, found.clear) == (None, 0.0, 12, False)
    assert round(100 * found.guessed) == 90


def test_hardly_a_push_or_hardly_none_is_told_only_of_answers_nearly_all_alike():
    rng = random.Random(5)
    for _ in range(3000):
        leaning = rng.random()
        answers = _run(lambda w, k, leaning=leaning: rng.random() < leaning)
        found, pushed = own_limit(answers), sum(p for _, p in answers)
        if found.clear and found.below_ms == 0.0:
            assert pushed <= 5
        if found.clear and found.below_ms is None:
            assert pushed >= 16


def test_the_readers_limit_is_found_among_wavering_answers():
    rng = random.Random(4)
    for _ in range(40):
        answers = [(w, rng.random() < share(Setup(w))) for w in WAITS_MS for _ in range(3)]
        found = own_limit(answers)
        middle = [-1.0, *[(a + b) / 2 for a, b in itertools.pairwise(WAITS_MS)], 300.0]
        fitting = {cut: sum((w < cut) == p for w, p in answers) for cut in middle}
        assert found.fitting == max(fitting.values())
        best = [cut for cut in middle if fitting[cut] == found.fitting]
        assert (found.above_ms is None) == (best[0] < 0) and (found.below_ms is None) == (best[-1] == 300.0)
        assert found.above_ms is None or found.above_ms < best[0]
        assert found.below_ms is None or found.below_ms > best[-1]


@pytest.mark.parametrize(
    "bad", [{"wait_ms": -1.0}, {"wait_ms": 271.0}, {"wait_ms": math.nan}, {"angle_deg": 61.0}, {"group": 50}]
)
def test_a_setting_outside_the_study_is_refused(bad: dict[str, float]):
    with pytest.raises(ValueError):
        Setup(**bad)


def test_answers_to_other_waits_and_no_answers_are_refused():
    with pytest.raises(ValueError):
        own_limit([])
    with pytest.raises(ValueError):
        own_limit([(50.0, True)])
    with pytest.raises(ValueError):
        places(Setup(), math.inf)


# ── the page's sentences ─────────────────────────────────────────────────────


def test_what_the_trick_says():
    straight = {group: JUDGED[group][0] for group in GROUPS}
    assert all(row[0] > 90 for row in straight.values())
    at = WAITS_MS.index(100.0)
    limits = [round(figures(Setup(0.0, 0.0, group)).limit_ms or 0) for group in GROUPS]
    assert limits == [164, 102, 96]
    said = _text("causality.sweet.context")
    assert f"noch {straight[2][at]} %" in said and f"{straight[25][at]} und {straight[75][at]} %" in said
    assert "von {} auf {} und {} ms".format(*limits) in said


def test_what_the_page_says_of_michotte_and_of_the_replication():
    said = _text("causality.sweet.michotte")
    for ms in MICHOTTE.values():
        assert f"{ms} ms" in said
    assert f"bis {REPLICATION['falls_to']:.0f} ms" in said and f"bis {REPLICATION['longest']:.0f} ms" in said


def test_what_the_model_says():
    numbers = _text("causality.model.numbers")
    fit = FITS[2]
    assert f"a = {fit.start}, τ = {fit.wait_ms:.0f} ms, φ = {fit.angle_deg}° und g = {100 * fit.floor:.0f} %" in numbers
    # Halving the odds takes ln 2 of a point.
    assert f"Je {fit.wait_ms * math.log(2):.0f} ms" in numbers
    assert f"dafür {FITS[75].wait_ms * math.log(2):.0f} ms" in numbers
    assert "49 verschiedene Filme" in _text("causality.model.intro") and len(WAITS_MS) * len(ANGLES_DEG) == 49
    assert len(GROUPS) == 3 and f"Drei Gruppen zu je {IN_A_GROUP} Studierenden" in _text("causality.model.intro")
    assert "0.9 cm" in _text("causality.model.momentum")
    assert figures(Setup(0.0, 60.0)).lacking == pytest.approx(1.0)
    assert f"{JUDGED[2][ANGLES_DEG.index(60.0)][0]} %" in _text("causality.model.real")


def test_what_the_method_says():
    misses = _text("causality.computed.misses")
    spread = [100 * math.sqrt(sum((share(s) - judged) ** 2 for s, judged in _films(g)) / 49) for g in GROUPS]
    assert f"{min(spread):.0f} bis {max(spread):.0f} Prozentpunkte" in misses
    assert f"bis zu {LARGEST_ERROR} Punkte unsicher" in misses
    worst, judged = max(_films(2), key=lambda film: abs(share(film[0]) - film[1]))
    assert (worst.wait_ms, worst.angle_deg) == (267.0, 0.0)
    assert f"{100 * judged:.0f} % in der Studie, {100 * share(worst):.0f} % in der Rechnung" in misses
    assert f"alle {1000 / 60:.0f} ms" in _text("causality.computed.screen")
    assert f"{SPEED_CM_S:.0f} cm in der Sekunde" in _text("causality.computed.screen")
    own = _text("causality.computed.own")
    # Five contrary answers of 21.
    five = own_limit(
        _run(lambda w, k: w < 200 and (w, k) not in {(0.0, 0), (33.0, 0), (67.0, 0), (100.0, 0), (133.0, 0)})
    )
    assert five.fitting == 16
    coin = 100 * five.guessed
    assert "mindestens 16 der 21 Antworten" in own and f"in {coin:.0f} von 100 Durchgängen" in own
    left_out = _text("causality.computed.left_out")
    assert f"in {OTHERS['low']:.0f} %" in left_out and f"in {OTHERS['high']:.0f} %" in left_out


def test_what_the_check_cases_say():
    why = _text("checks.cases.causality.others.why")
    films = [(s.wait_ms, share(s)) for s, _ in _films(2)]
    waited = sum(wait * p for wait, p in films) / sum(p for _, p in films)
    assert f"im Mittel {OTHERS['waited']:.0f} ms, in der Rechnung {waited:.0f} ms" in why
    for key, group in (("tenth", 2), ("used", 75)):
        reads = _text(f"checks.cases.causality.{key}.reads")
        assert (
            f"{JUDGED[group][0][WAITS_MS.index(100.0)]} %" in reads
            and f"auf {ERRORS_AT_100_MS[group]} Punkte genau" in reads
        )
    here = f"{100 * share(Setup(100.0)):.0f} %"
    assert here == "72 %"
    assert here in _text("checks.cases.causality.tenth.why") and here in _text("checks.cases.causality.used.why")
    assert f"{figures(Setup()).limit_ms:.1f} ms" in _text("checks.cases.causality.limit.step")


@pytest.mark.parametrize("code", ["en", "es", "fr", "it", "hu", "zh"])
def test_every_language_states_the_same_figures(code: str):
    def numbers(node: object, path: str = "") -> dict[str, list[str]]:
        if isinstance(node, dict):
            return {k: v for key, below in node.items() for k, v in numbers(below, f"{path}.{key}").items()}
        plain = re.sub(r"(\d),(\d)", r"\1.\2", str(node))
        return {path: sorted(re.findall(r"\d+(?:\.\d+)?|{{\w+}}", plain))}

    read = {c: json.loads((LOCALES / f"{c}.json").read_text(encoding="utf8")) for c in ("de-CH", code)}
    assert numbers(read[code]) == numbers(read["de-CH"])


def test_the_check_cases_hold():
    for result in results("causality"):
        assert result.deviation <= result.tolerance, result.key
