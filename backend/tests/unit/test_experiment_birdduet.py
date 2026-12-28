"""The bird that sings with two voices (``bird_syrinx.py``): the figures its page states, in seven languages; the sum and its swelling
against each other; the glides against a sum over time; one voice's overtones; and what the engine refuses."""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import birdduet as checks
from staunlabor.domain.experiments import bird_syrinx as engine
from staunlabor.domain.experiments.bird_syrinx import (
    SYLLABLE_S,
    Setup,
    figures,
    pitch_hz,
    pressure,
    swell,
    turns,
    voices,
)

PAGE = Setup()
MAGPIE = Setup(left_hz=1538.0, left_glide=0.0, right_hz=1775.0, right_glide=0.0)
MOCKINGBIRD = replace(MAGPIE, left_hz=2145.0, right_hz=2695.0)
CARDINAL = Setup(way="relay")
#: Suthers, Vallet and Kreutzer 2012 on canaries: "fundamental frequencies below about 2.6 kHz are usually produced on the left side",
#: "frequencies above about 3.5 kHz are produced on the right side of the syrinx".
CANARY_KHZ = (2.6, 3.5)
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/birdduet"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")


def words(language: str) -> dict[str, dict[str, str]]:
    """The page's words with plain spaces and decimal points."""
    text = (LOCALES / f"{language}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    if language in ("es", "fr", "it", "hu"):
        for figure in ("2,6", "3,5", "3,75", "4,2", "2,48", "0,498", "1,2"):
            text = text.replace(figure, figure.replace(",", "."))
    found: dict[str, dict[str, str]] = json.loads(text)["experiments"]["birdduet"]
    return found


def test_the_page_starts_an_octave_apart_and_ends_at_three_semitones() -> None:
    first, last = figures(PAGE, 0.0), figures(PAGE, SYLLABLE_S)
    assert (first.left_hz, first.right_hz) == (1500.0, 3000.0)
    assert first.interval_start == pytest.approx(12.0)
    assert last.interval_end == pytest.approx(3.0)
    assert last.left_hz is not None and last.right_hz is not None
    assert 12 * math.log2(last.right_hz / last.left_hz) == pytest.approx(3.0)
    # The one rises while the other falls.
    assert last.left_hz > 1500.0 and last.right_hz < 3000.0


def test_the_magpies_two_notes_lie_between_the_keys_and_swell_every_4_2_ms() -> None:
    shown = figures(MAGPIE, 0.25)
    assert shown.difference_hz == 1775 - 1538 == 237
    assert shown.swell_ms is not None
    assert round(shown.swell_ms, 1) == 4.2
    assert round(shown.interval_start, 2) == 2.48
    assert shown.interval_start == shown.interval_end


def test_the_mockingbirds_swell_550_times_a_second() -> None:
    assert figures(MOCKINGBIRD, 0.0).difference_hz == 550.0
    # Zollinger and others 2008, legend of Fig. 7: "The bird adds phonation from the right side of the syrinx in second syllable".
    assert MOCKINGBIRD.right_hz > MOCKINGBIRD.left_hz
    assert "Auch bei der Spottdrossel kam der höhere Ton von der rechten Seite" in words("de-CH")["model"]["left_out"]


def test_the_cardinals_sides_change_over_half_way() -> None:
    share = figures(CARDINAL, 0.0).change_share
    assert round(share, 3) == 0.498
    change_s = share * SYLLABLE_S
    before, after = figures(CARDINAL, change_s - 1e-6), figures(CARDINAL, change_s)
    assert (before.left_hz, after.right_hz) == (None, None)
    assert before.right_hz == pytest.approx(3750.0, rel=1e-4)
    assert after.left_hz == pytest.approx(3750.0)
    # Never two notes at once, so nothing to swell.
    assert after.difference_hz is None and after.swell_ms is None


def test_the_change_leaves_no_seam_in_the_sound() -> None:
    """The left side takes the swing up where the right one leaves it: no step larger than the swing itself makes."""
    sung = voices(CARDINAL)
    change_s = figures(CARDINAL, 0.0).change_share * SYLLABLE_S
    step = 1e-7
    assert abs(pressure(sung, change_s + step) - pressure(sung, change_s - step)) < 2 * math.pi * 3760 * 2 * step


@pytest.mark.parametrize(("side", "other"), [("left", "right"), ("right", "left")])
def test_a_shut_side_is_silent_and_leaves_the_other_as_it_was(side: str, other: str) -> None:
    alone = figures(replace(PAGE, open=side), 0.2)
    both = figures(PAGE, 0.2)
    assert getattr(alone, f"{other}_hz") is None
    assert getattr(alone, f"{side}_hz") == getattr(both, f"{side}_hz")
    assert alone.difference_hz is None
    # Its share of the song is left out, not taken over.
    lone = voices(replace(CARDINAL, open=side))
    assert [voice.side for voice in lone] == [side]
    assert swell(lone, 0.0 if side == "left" else SYLLABLE_S) == 0.0


@pytest.mark.parametrize("setup", [PAGE, MAGPIE, CARDINAL])
def test_the_turns_are_the_pitch_summed_up(setup: Setup) -> None:
    for voice in voices(setup):
        steps, length = 20_000, voice.end_s - voice.start_s
        middles = (voice.start_s + length * (i + 0.5) / steps for i in range(steps))
        total = sum(pitch_hz(voice, middle) or 0.0 for middle in middles) * length / steps
        assert turns(voice, voice.end_s) - voice.from_turns == pytest.approx(total, rel=1e-7)


def test_the_sound_keeps_within_its_swell_and_reaches_it() -> None:
    sung = voices(MAGPIE)
    times = [0.1 + i / 200_000 for i in range(2000)]
    assert all(abs(pressure(sung, time)) <= swell(sung, time) + 1e-9 for time in times)
    for time in times[::97]:
        quick = math.sin(math.pi * (turns(sung[0], time) + turns(sung[1], time)))
        assert abs(pressure(sung, time)) == pytest.approx(swell(sung, time) * abs(quick), abs=1e-9)
    # Two equal notes swing twice as far as one, all the time.
    same = voices(replace(MAGPIE, right_hz=1538.0))
    assert {round(swell(same, time), 9) for time in times[::100]} == {2.0}
    assert figures(replace(MAGPIE, right_hz=1538.0), 0.0).swell_ms is None


def test_overtones_of_one_voice_keep_their_interval() -> None:
    """The dashed line: a note that glides as the left one does keeps its distance; the page's right note does not."""
    kept = replace(PAGE, right_glide=PAGE.left_glide)
    for time in (0.0, 0.2, 0.5):
        shown = figures(kept, time)
        assert shown.left_hz is not None and shown.right_hz is not None
        assert shown.right_hz / shown.left_hz == pytest.approx(2.0)
    assert figures(PAGE, 0.0).interval_end != figures(PAGE, 0.0).interval_start


@pytest.mark.parametrize("language", LANGUAGES)
def test_the_prose_states_the_engines_figures(language: str) -> None:
    text = words(language)
    for figure in ("1538", "1775"):
        assert figure in text["at"]["bird"]
    assert "1775 − 1538 = 237" in text["model"]["swell"] and "4.2" in text["model"]["swell"]
    assert "3.75" in text["computed"]["change"]
    assert "3.5" in text["sweet"]["relay"]
    for khz in CANARY_KHZ:
        assert f"{khz}" in text["sweet"]["canary"]


def test_the_page_starts_the_shared_glide_within_the_cardinals_figures() -> None:
    assert 6000 <= CARDINAL.high_hz <= 7000
    assert 3500 <= CARDINAL.switch_hz <= 4000
    assert CARDINAL.low_hz == 2000


def test_every_check_case_holds() -> None:
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"way": "trio"}, "at once or one after the other"),
        ({"open": "none"}, "both sides are open"),
        ({"left_hz": 499.0}, "left_hz must be 500 to 4000"),
        ({"right_hz": 4001.0}, "right_hz must be 500 to 4000"),
        ({"left_glide": -13.0}, "left_glide must be -12 to 12"),
        ({"right_glide": math.nan}, "right_glide must be -12 to 12"),
        ({"high_hz": 4999.0}, "high_hz must be 5000 to 8000"),
        ({"low_hz": 3001.0}, "low_hz must be 1000 to 3000"),
        ({"switch_hz": 3199.0}, "switch_hz must be 3200 to 4800"),
    ],
)
def test_it_refuses_what_is_out_of_bounds(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)  # type: ignore[arg-type]


def test_it_refuses_a_moment_outside_the_syllable() -> None:
    for time in (-0.01, 0.51, math.nan):
        with pytest.raises(ValueError, match=r"time is 0 to 0\.5 s"):
            figures(PAGE, time)
    assert engine.SYLLABLE_S == 0.5
