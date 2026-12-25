"""The tone behind the noise (``continuity_illusion.py``, the page ``tonethroughnoise``): every figure of the page's sentences is
asserted here, and the filter's closed form against the sum over the hertz."""

from __future__ import annotations

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import continuity_illusion as engine
from staunlabor.domain.experiments import tonethroughnoise_figures

pytestmark = pytest.mark.unit

START = engine.Setup()

#: What the page tells of the experiments, as Warren, Obusek and Ackroff (1972) have it; the two levels are read off their figure 2,
#: at 1000 Hz, dB above a threshold measured while the tone alternated with the louder sound (their note 4): not the page's dB,
#: only the distance between the two is taken over.
WARREN = {"hidden": 45, "goes_on": 35, "people": 6, "sounds_ms": 300, "silence_ms": 50, "hole_hz": (700, 1400)}
#: A narrow noise behind a wider one: how many of how many still heard it, and through how many seconds.
CARRIED = (8, 15, 20)


def _with(**change: float | str) -> engine.ToneFigures:
    return tonethroughnoise_figures(replace(START, **change))  # type: ignore[arg-type]


def test_the_page_starts_with_a_tone_the_noise_would_hide_by_13_8_db():
    assert engine.Setup("noise", 45.0, 70.0, 1000.0, 1.0, 200.0) == START
    f = tonethroughnoise_figures(START)
    assert f"{f.limit_db:.1f}" == "58.8" and f"{f.spare_db:.1f}" == "13.8"
    assert f.state == "on" and f.clear
    # From 707 to 1414 Hz: an octave round the tone.
    assert [round(hz) for hz in engine.band_hz(START)] == [707, 1414]


def test_without_noise_a_tone_above_3_4_db_leaves_a_gap():
    f = _with(fill="silence")
    assert f"{f.limit_db:.1f}" == "3.4" and f.state == "gap"
    # No tone of the page is that soft: in silence the gap is always heard.
    assert engine.TONE_DB[0] > f.limit_db


def test_the_tone_in_the_noise_would_add_less_than_a_tenth_of_a_decibel_and_an_octave_higher_32():
    f = tonethroughnoise_figures(START)
    assert f"{f.without_db:.1f}" == "62.7" and f"{f.with_db:.1f}" == "62.8" and f"{f.louder_db:.2f}" == "0.07"
    high = _with(noise_hz=2000.0)
    assert f"{high.without_db:.1f}" == "12.6" and f"{high.with_db:.1f}" == "45.0" and f"{high.louder_db:.0f}" == "32"
    assert f"{high.limit_db:.1f}" == "8.6" and high.state == "gap"


def test_a_tone_just_hidden_would_add_1_5_db():
    just = _with(tone_db=tonethroughnoise_figures(START).limit_db)
    assert just.spare_db == 0 and just.state == "edge" and f"{just.louder_db:.1f}" == "1.5"


def test_the_three_answers_part_at_the_limit_and_10_db_below_it():
    assert engine.BELOW_DB == 10.0
    assert [_with(tone_db=db).state for db in (48.7, 48.8, 58.7, 58.8)] == ["on", "edge", "edge", "gap"]
    # The page's tone needs a noise of 57 dB to be hidden at all, and of 67 to be heard going on.
    assert [_with(noise_db=db).state for db in (56, 57, 66, 67)] == ["gap", "edge", "edge", "on"]


def test_the_page_tells_the_experiments_as_the_sources_have_them():
    assert WARREN["hidden"] - WARREN["goes_on"] == engine.BELOW_DB
    # The model's own limit for their noise, in dB of another kind than theirs.
    assert f"{_with(noise_db=80.0, wide_oct=1 / 3).limit_db:.1f}" == "73.2"
    words = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/tonethroughnoise/en.json"
    page = json.loads(words.read_text(encoding="utf8").replace("\u00a0", " "))["experiments"]["tonethroughnoise"]
    low, high = WARREN["hole_hz"]
    assert f"from {low} to {high} Hz" in page["model"]["notch"]
    assert f"{WARREN['sounds_ms']} ms" in page["model"]["time"]
    assert "{} of {} people heard it go on for as long as {} seconds".format(*CARRIED) in page["model"]["time"]
    assert f"{WARREN['silence_ms']} ms of silence" in page["sweet"]["picture"]
    assert WARREN["people"] == 6 and "the mean of six people" in page["model"]["warren"]


def test_the_same_noise_spread_over_three_octaves_hides_5_4_db_less():
    wide = _with(wide_oct=3.0)
    assert f"{tonethroughnoise_figures(START).limit_db - wide.limit_db:.1f}" == "5.4"
    assert wide.state == "edge"


def test_the_ear_s_filter_at_1000_hz_is_133_hz_wide_and_the_ratio_4_db():
    assert f"{engine.passed_hz(1000, 1e-9, 1e5):.0f}" == "133"
    assert f"{10 * math.log10(engine.RATIO):.1f}" == "-4.0"
    # p = 4f/ERB at 1000 Hz.
    assert f"{4000 / engine.passed_hz(1000, 1e-9, 1e5):.0f}" == "30"


@pytest.mark.parametrize(("low", "high"), [(707.0, 1414.0), (1200.0, 1800.0), (500.0, 900.0), (300.0, 1000.0)])
def test_what_passes_the_filter_is_the_sum_over_its_curve(low: float, high: float):
    p = 4 * 1000 / (24.7 * 5.37)
    n = 20_000
    step = (high - low) / n
    x = [p * abs(low + (i + 0.5) * step - 1000) / 1000 for i in range(n)]
    assert engine.passed_hz(1000, low, high) == pytest.approx(step * sum((1 + v) * math.exp(-v) for v in x), rel=1e-6)


def test_a_louder_noise_never_hides_less_and_at_the_tone_s_pitch_it_hides_most():
    limits = [_with(noise_db=db).limit_db for db in range(30, 81, 5)]
    assert limits == sorted(limits)
    # By steps of a twentieth of an octave: the best place is a little under the tone, where the noise is narrower.
    pitches = [250 * 2 ** (i / 20) for i in range(81)]
    best = max(pitches, key=lambda hz: _with(noise_hz=hz).limit_db)
    assert 700 < best <= 1000


def test_the_effect_is_clear_from_50_to_250_ms():
    assert engine.CLEAR_MS == (50.0, 250.0)
    assert [_with(gap_ms=ms).clear for ms in (50, 250, 251, 400)] == [True, True, False, False]
    # The source has it for the tone as well as for the noise: the page's tone between two gaps keeps to it too.
    front = Path(__file__).parents[3] / "frontend/src"
    rounds = (front / "features/experiments/tonethroughnoise-rounds.ts").read_text(encoding="utf8")
    tone = re.search(r"const TONE_MS = (\d+);", rounds)
    assert tone and engine.CLEAR_MS[0] <= int(tone[1]) <= engine.CLEAR_MS[1]
    words = (front / "shared/i18n/locales/exhibits/tonethroughnoise/en.json").read_text(encoding="utf8")
    words = words.replace("\u00a0", " ")
    assert f"The tone in between lasts {tone[1]} ms" in words
    assert f"the tone between two gaps lasts {tone[1]} ms" in words
    # The formula itself knows no time.
    assert _with(gap_ms=400).limit_db == tonethroughnoise_figures(START).limit_db


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"fill": "music"}, "silence or noise"),
        ({"tone_db": 80.0}, "tone's level in dB is 20 to 75"),
        ({"noise_db": math.nan}, "noise's level in dB is 30 to 80"),
        ({"noise_hz": 200.0}, "pitch in Hz is 250 to 4000"),
        ({"wide_oct": 0.0}, "width in octaves is 0.3 to 3"),
        ({"gap_ms": 401.0}, "gap in ms is 50 to 400"),
    ],
)
def test_the_engine_refuses_what_the_page_cannot_set(change: dict[str, float | str], words: str):
    with pytest.raises(ValueError, match=words):
        _with(**change)


def test_the_six_checks_hold_and_read_as_their_words_say():
    found = {r.key: r for r in results("tonethroughnoise")}
    assert list(found) == ["silence", "hirsh", "wide", "page", "above", "louder"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, True, True, True, True]
    read = {key: f"{r.expected:.2f}" for key, r in found.items()}
    assert read == {
        "silence": "3.37",
        "hirsh": "61.16",
        "wide": "63.31",
        "page": "58.75",
        "above": "8.62",
        "louder": "1.46",
    }
    assert f"{tonethroughnoise_figures(replace(START, noise_db=80.0, wide_oct=3.0)).limit_db - 61.16:.0f}" == "2"
