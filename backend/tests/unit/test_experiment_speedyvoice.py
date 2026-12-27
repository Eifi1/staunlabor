"""The voice played faster (``speedyvoice``): every figure the page, its checks and its section in the docs state, from the
engine: 240 Hz for 120 at double speed, the 80 cuts a second that hum, the piece lengths that fit by luck, the half period
that always suffices, and that the pieces which fit keep the pitch."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from itertools import pairwise
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import speedyvoice as checks
from staunlabor.domain.experiments import pitch_time as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
BLIND = replace(PAGE, method="blind")
MATCHED = replace(PAGE, method="matched")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/speedyvoice"
STUDY = {"listeners": 14, "ordinary": 2.5, "slower": (6.6, 99.8), "faster": (15.6, 41.9)}
"""Gransier, Peeters and Wouters, Sci. Rep. 13, 2874 (2023): syllables a second and the per cent of keywords repeated correctly."""


def test_the_page_starts_with_the_recording_run_at_double_speed():
    f = e.figures(PAGE)
    assert (PAGE.method, PAGE.speed, PAGE.pitch_hz, PAGE.piece_ms, PAGE.tolerance_ms) == ("tape", 2.0, 120.0, 25.0, 5.0)
    assert (f.recording_s, f.played_s, f.syllables_s) == (1.25, 0.625, 8.0)
    assert f"{f.heard_hz:.0f}" == "240"


def test_running_the_recording_multiplies_every_pitch():
    for speed in (0.5, 1.0, 1.5, 3.0):
        for pitch in (80.0, 120.0, 250.0):
            f = e.figures(e.Setup("tape", speed, pitch))
            assert f.heard_hz == pytest.approx(speed * pitch, rel=2e-3)


def test_blind_pieces_hum_with_the_cuts():
    f = e.figures(BLIND)
    assert (f.skipped_s, f.skipped_periods, f.cuts_hz) == (0.0125, 1.5, 80.0)
    assert f"{f.heard_hz:.0f}" == "80" and f.seam == pytest.approx(0, abs=1e-12)


def test_blind_pieces_fit_by_luck_where_whole_periods_are_passed_over():
    # Double speed, 120 Hz: a hop of a period, two, three, four.
    assert [f"{2 * n * 1000 / 120:.1f}" for n in (1, 2, 3, 4)] == ["16.7", "33.3", "50.0", "66.7"]
    f = e.figures(replace(BLIND, piece_ms=50.0))
    assert f.skipped_periods == 3 and f.seam == pytest.approx(1) and f"{f.heard_hz:.0f}" == "120"
    assert f"{100 * e.figures(replace(BLIND, piece_ms=30.0)).seam:.0f}" == "81"
    # Another voice, the same pieces.
    other = e.figures(replace(BLIND, piece_ms=50.0, pitch_hz=110.0))
    assert other.skipped_periods == pytest.approx(2.75) and f"{100 * other.seam:.0f}" == "71"


def test_blind_pieces_of_a_steady_tone_sound_at_the_cuts_distances_from_the_raised_tone():
    # 120 Hz, twice as fast, a hop of 15 ms: 240 Hz less one, two, three times 66.7 Hz.
    hop, n = 240, 48_000
    out = [0.0] * n
    for k in range(n // hop + 1):
        for j in range(-hop, hop):
            if 0 <= k * hop + j < n:
                out[k * hop + j] += e.weight(j, hop) * math.sin(2 * math.pi * 120 * (2 * k * hop + j) / e.RATE_HZ)

    def strength(hz: float) -> float:
        turns = [2 * math.pi * hz * i / e.RATE_HZ for i in range(n)]
        s = sum(v * math.sin(a) for v, a in zip(out, turns, strict=True))
        c = sum(v * math.cos(a) for v, a in zip(out, turns, strict=True))
        return 2 * math.hypot(s, c) / n

    cuts = e.RATE_HZ / hop
    assert strength(240 - 2 * cuts) > 0.9 and strength(240 - cuts) > 0.1
    assert strength(120) < 0.01 and strength(240) < 0.05


def test_pieces_that_fit_keep_the_pitch():
    f = e.figures(MATCHED)
    assert f"{f.heard_hz:.0f}" == "120" and f"{100 * f.seam:.0f}" == "97"
    assert f"{1000 * f.enough_s:.1f}" == "4.2"
    for change in ({"speed": 3.0}, {"speed": 0.5}, {"pitch_hz": 210.0}, {"pitch_hz": 100.0, "piece_ms": 40.0}):
        setup = replace(MATCHED, **change)
        f = e.figures(setup)
        assert f.heard_hz == pytest.approx(setup.pitch_hz, rel=0.01) and f.seam > 0.9


def test_a_piece_moved_too_little_does_not_reach_the_place_that_fits():
    f = e.figures(replace(MATCHED, tolerance_ms=1.0))
    assert f"{100 * f.seam:.0f}" == "21" and abs(f.heard_hz - 120) > 10


def test_every_piece_stays_within_its_tolerance_and_no_tolerance_is_blind():
    result = e.played(MATCHED)
    hop = 200
    assert all(abs(m - 2 * k * hop) <= 80 for k, m in enumerate(result.middles))
    assert any(m != 2 * k * hop for k, m in enumerate(result.middles))
    assert e.played(replace(MATCHED, tolerance_ms=0.0)) == e.played(BLIND)


def test_at_ordinary_speed_every_way_gives_the_recording_back():
    voice = e.spoken(120.0, 1.0)
    for method in e.METHODS:
        assert e.played(e.Setup(method, 1.0)).samples == pytest.approx(voice, abs=1e-12)


def test_two_windows_a_hop_apart_add_up_to_one():
    assert all(e.weight(j, 200) + e.weight(j - 200, 200) == pytest.approx(1) for j in range(200))


def test_the_nearest_fitting_place_is_never_further_than_half_a_period():
    for pitch in (80.0, 90.0, 120.0, 250.0):
        period = 1 / pitch
        furthest = max(abs(s - round(s / period) * period) for s in (i * 1e-5 for i in range(4000)))
        enough = 1 / (2 * pitch)
        assert furthest <= enough + 1e-12 and furthest > 0.99 * enough
    assert f"{1000 / 90 / 2:.2f}" == "5.56" and f"{1000 / 80 / 2:.2f}" == "6.25"


def test_the_phrase_is_five_vowels_and_goes_silent_between_them():
    voice = e.spoken(120.0, 1.0)
    assert len(voice) == 20_000 and "".join(e.PHRASE) == "aioue"
    assert all(abs(voice[4000 * k]) < 1e-12 for k in range(5))
    assert max(map(abs, voice)) < 0.5


def test_the_seams_are_what_the_middles_say():
    result = e.played(MATCHED)
    skipped = [(b - a - 200) * 120 / e.RATE_HZ for a, b in pairwise(result.middles)]
    assert e.figures(MATCHED).seam == pytest.approx(sum(map(e.seam_left, skipped)) / len(skipped))


def test_what_is_out_of_bounds_is_refused():
    for bad in (
        {"method": "vocoder"},
        {"speed": 0.4},
        {"speed": 3.1},
        {"pitch_hz": 79.0},
        {"pitch_hz": 251.0},
        {"piece_ms": 9.0},
        {"piece_ms": math.nan},
        {"tolerance_ms": -0.5},
        {"tolerance_ms": 11.0},
    ):
        with pytest.raises(ValueError, match=r"the way is|the speed is|the voice is|a piece is"):
            replace(PAGE, **bad)


def test_every_check_holds():
    answers = {r.key: r for r in results("speedyvoice")}
    assert list(answers) == [c.key for c in checks.CASES] == ["tape", "quarter", "kept", "seam", "hum", "enough"]
    assert all(r.deviation <= r.tolerance for r in answers.values())
    assert [k for k, r in answers.items() if r.derived] == ["seam", "hum", "enough"]
    assert [f"{answers[k].expected:.4g}" for k in answers] == ["240", "0.9375", "120", "0.809", "80", "5.556"]
    # As the texts say: 80.01 Hz measured, and 240 Hz met to one part in ten thousand.
    assert f"{answers['hum'].measured:.2f}" == "80.01"
    assert round(answers["tape"].deviation, 4) == 0.0001


def test_the_words_give_the_listeners_study_as_it_was():
    text = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]["speedyvoice"]["sweet"]["heard"]
    for figure in ("14", "2.5", *map(str, STUDY["slower"]), *map(str, STUDY["faster"])):
        assert figure in text
