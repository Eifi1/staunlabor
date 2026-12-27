"""The voice on a thread (``string_telephone.py``): every figure the page states, the model's limits, its refusals."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks.cupphone import CASES
from staunlabor.domain.experiments import string_telephone as e

PAGE = e.Phone()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/cupphone"
#: Onizuka, § 4-1: "800mまでは明瞭な音声を聴くことができた。この点で糸が切れた", up to 800 m speech was clear, there the thread broke.
UNDERSTOOD_M = 800


def test_every_check_case_holds() -> None:
    for case in CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key


def test_at_the_start_the_thread_brings_the_voice_the_air_does_not() -> None:
    f = e.figures(PAGE)
    assert f.outcome == "heard"
    assert (round(f.cup_db), round(f.thread_db or 0), round(f.air_db)) == (71, 65, 15)
    # "49 dB more", and where they come from: 26 caught in the cup, 29.5 not lost by spreading, 6 taken by cups and thread.
    assert round((f.thread_db or 0) - f.air_db) == 49
    assert round(f.cup_db - PAGE.level_db) == 26
    assert round(PAGE.level_db - f.air_db, 1) == 29.5
    assert round(f.cup_db - (f.thread_db or 0)) == 6


def test_the_voice_in_the_thread_is_nine_times_as_fast_as_in_the_air_and_the_pluck_is_slowest() -> None:
    f = e.figures(PAGE)
    assert round(f.thread_ms or 0, 1) == 9.3
    assert round(f.air_ms) == 87
    assert round(f.pluck_ms or 0) == 244
    assert 9 < f.air_ms / (f.thread_ms or 1) < 9.5
    # Pulling harder speeds up the sideways wave alone.
    harder = e.figures(replace(PAGE, pull_n=4.0))
    assert harder.thread_ms == f.thread_ms
    assert harder.pluck_ms == pytest.approx((f.pluck_ms or 0) / 2)


def test_the_two_ways_to_measure_the_speed_agree_within_three_percent() -> None:
    assert round(2 * 60.4 / 0.0374) == e.THREAD_M_S
    # Neighbouring wave patterns at 910 and 965 Hz: v = L·(ν₂ − ν₁), 3320 m/s in the paper.
    assert round(60.4 * (965 - 910), -1) == 3320
    assert 60.4 * (965 - 910) / e.THREAD_M_S - 1 < 0.03


def test_thirty_metres_of_thread_leave_half_the_energy_and_the_air_a_nine_hundredth() -> None:
    left_in_thread = 10 ** (-e.LOSS_DB_M * 30 / 10)
    left_in_air = 10 ** ((e.air_db(0, 30) - e.air_db(0, 1)) / 10)
    assert left_in_thread == pytest.approx(0.5, abs=0.002)
    assert left_in_air == pytest.approx(1 / 900)


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_page_says_how_far_onizuka_understood_speech(code: str) -> None:
    words = json.loads((WORDS / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    assert f"{UNDERSTOOD_M} m" in words["experiments"]["cupphone"]["sweet"]["far"]


def test_the_best_pull_is_the_weight_of_sixty_to_a_hundred_grams_and_harder_is_worse() -> None:
    pulls = [e.PULL_N[0] * (e.PULL_N[1] / e.PULL_N[0]) ** (k / 400) for k in range(401)]
    best = max(pulls, key=lambda t: e.carry_db(30.0, t))
    assert 1000 * best / e.G0 == pytest.approx(70, abs=1)
    # The curve is flat there: from 0.6 to 1 N, 60 to 100 g, all lies within the decibel to which it was read.
    assert [round(newton * 1000 / e.G0, -1) for newton in (0.6, 1.0)] == [60, 100]
    assert e.carry_db(30.0, best) - min(e.carry_db(30.0, 0.6), e.carry_db(30.0, 1.0)) < 1
    # The measured point at 100 g, read off: −6 dB, 2 below the curve.
    assert dict(e.MEASURED)[100.0] - -6.0 == 2
    # Ten times as hard; and from the page's start to the slider's end, the weight of about a kilogram.
    assert round(e.carry_db(30.0, 0.7) - e.carry_db(30.0, 7.0)) == 14
    assert round(e.carry_db(30.0, 1.0) - e.carry_db(30.0, 9.8)) == 18
    # A thousandfold weaker or stronger is never asked: the readings span the slider.
    assert e.MEASURED[0][0] <= 1000 * e.PULL_N[0] / e.G0
    assert 1000 * e.PULL_N[1] / e.G0 <= e.MEASURED[-1][0]


def test_the_readings_themselves_are_met_and_the_line_runs_between_them() -> None:
    for grams, db in e.MEASURED:
        assert e.carry_db(e.MEASURED_M, grams * e.G0 / 1000) == pytest.approx(db)
    for (g0, d0), (g1, d1) in pairwise(e.MEASURED):
        assert e.carry_db(e.MEASURED_M, math.sqrt(g0 * g1) * e.G0 / 1000) == pytest.approx((d0 + d1) / 2)


def test_the_model_stays_within_five_decibels_of_the_other_run_of_the_paper() -> None:
    # Figure 3, 200 g, read off: −2 dB at 5 m, −9 at 60 m.
    for metres, db in ((5.0, -2.0), (60.0, -9.0)):
        assert abs(e.carry_db(metres, 0.2 * e.G0) - db) < 5


def test_the_thread_hangs_through_and_lies_on_the_ground_when_it_is_too_long_for_its_pull() -> None:
    f = e.figures(PAGE)
    assert round(100 * (f.sag_m or 0)) == 7
    assert round(f.longest_m) == 122
    long = replace(PAGE, length_m=100.0)
    assert round(100 * (e.figures(long).sag_m or 0)) == 81
    assert e.figures(replace(long, pull_n=0.67)).outcome == "ground"
    assert e.figures(replace(long, pull_n=0.68)).outcome == "heard"
    # Just at the longest the cups' height is reached.
    assert e.sag_m(f.longest_m, PAGE.pull_n) == pytest.approx(e.HEIGHT_M)


def test_a_silent_thread_brings_nothing_and_the_air_goes_on() -> None:
    air = e.figures(PAGE).air_db
    for thread in ("held", "slack"):
        f = e.figures(replace(PAGE, thread=thread))
        assert f.outcome == thread
        assert (f.thread_ms, f.pluck_ms, f.thread_db) == (None, None, None)
        assert f.air_db == air
    assert e.figures(replace(PAGE, thread="slack")).sag_m is None
    # Held by a hand and lying on the ground: the ground is named.
    assert e.figures(e.Phone(length_m=100.0, pull_n=0.2, thread="held")).outcome == "ground"


def test_every_outcome_is_reached_and_only_a_faint_voice_at_a_hard_pull_is_lost_on_a_free_thread() -> None:
    assert e.figures(e.Phone(level_db=60.0)).outcome == "both"
    assert e.figures(e.Phone(level_db=20.0, pull_n=9.8)).outcome == "faint"
    assert e.figures(e.Phone(level_db=30.0)).outcome == "heard"
    # The voice at the start is lost in the quiet beyond 5.6 m of air.
    assert e.air_db(45.0, 5.6) > e.QUIET_DB > e.air_db(45.0, 5.7)


def test_a_weak_pull_is_marked_unsteady() -> None:
    assert e.figures(replace(PAGE, pull_n=0.39)).unsteady
    assert not e.figures(replace(PAGE, pull_n=0.4)).unsteady
    assert not e.figures(replace(PAGE, pull_n=0.2, thread="slack")).unsteady


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"level_db": 19.9}, "20 to 70"),
        ({"length_m": 100.1}, "5 to 100"),
        ({"pull_n": math.nan}, "0.1 to 9.8"),
        ({"thread": "wet"}, "free, held, slack"),
    ],
)
def test_it_refuses_what_it_cannot_reckon(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)
