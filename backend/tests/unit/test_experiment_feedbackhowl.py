"""The howling microphone's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the start's 2746 Hz, 5.9 dB a turn, 11 turns and 16 ms, the tones 686 Hz apart of
which six gain; the tone that moves with the microphone, 2288 Hz at 60 cm and 2640 Hz at 65; the cures' 12 dB; the growth of 50 dB a second.
Beside it the loop itself, sent round turn by turn as a wave that meets its own echo; the promise that coming nearer never makes this loop
weaker; the levels' books; the refusals; and the sentences held to the engine's numbers in seven languages.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import audio_feedback as engine

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/feedbackhowl"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: The year of RaneNote 158, whose loop the page's is.
RANE_YEAR = 2005


def _words(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]["feedbackhowl"]


def test_the_start_howls_at_2746_hz_after_11_turns():
    f = engine.figures(PAGE)
    assert f.state == "howls" and f.swings == 4 and f.growing == 6
    assert f"{f.tone_hz:.0f} {f.spacing_hz:.0f} {1000 * f.turn_s:.2f}" == "2746 686 1.46"
    assert f"{f.loop_db:.1f} {f.full_turns} {1000 * f.full_s:.0f}" == "5.9 11 16"


def test_the_howl_glides_down_and_jumps_up_as_the_microphone_moves_away():
    tones = {cm: engine.figures(replace(PAGE, distance_m=cm / 100)) for cm in (50, 60, 65)}
    assert [f"{f.tone_hz:.0f}" for f in tones.values()] == ["2746", "2288", "2640"]
    assert [f.swings for f in tones.values()] == [4, 4, 5]


def test_a_step_back_and_a_turn_by_120_degrees_cost_the_same_12_db():
    back, turned = replace(PAGE, distance_m=2.0), replace(PAGE, angle_deg=120.0)
    hz = 2500.0
    assert engine.loop_db(PAGE, hz) - engine.loop_db(back, hz) == pytest.approx(40 * math.log10(2), rel=1e-12)
    assert engine.loop_db(PAGE, hz) - engine.loop_db(turned, hz) == pytest.approx(40 * math.log10(2), rel=1e-12)
    assert f"{40 * math.log10(2):.0f}" == "12"
    assert engine.figures(back).state == engine.figures(turned).state == "fades"
    # Turning helps only a microphone that hears less from behind.
    assert engine.figures(replace(turned, pattern="omni")).state == "howls"


def test_the_edge_grows_slowly_and_nothing_howls_from_the_silent_distance_on():
    f = engine.figures(replace(PAGE, distance_m=0.98))
    assert f.state == "howls" and f.full_turns == 352 and f"{f.full_s:.1f}" == "1.0"
    for gain, angle, favourite in itertools.product((-6.0, 0.0, 12.0), (0.0, 70.0), (1500.0, 2500.0, 4000.0)):
        setup = replace(PAGE, gain_db=gain, angle_deg=angle, favourite_hz=favourite)
        silent = engine.figures(setup).silent_m
        for further in (1.0, 1.01, 1.3):
            if 0.25 <= silent * further <= 6:
                assert engine.figures(replace(setup, distance_m=silent * further)).state != "howls"


def test_a_tone_that_comes_back_alike_is_on_the_edge():
    # One metre is 7 swings of 2402.4 Hz: nothing gained, nothing lost.
    f = engine.figures(engine.Setup(1.0, 0.0, 0.0, "omni", 2402.4))
    assert f.state == "edge" and f.growing == 0
    assert f.full_turns is None and f.full_s is None and f.fade_s is None


@pytest.mark.parametrize("favourite", [1500.0, 2100.0, 2500.0, 4000.0])
def test_coming_nearer_never_makes_the_loop_weaker(favourite: float):
    places = [0.25 * 24 ** (i / 2000) for i in range(2001)]
    loops = [engine.figures(engine.Setup(min(d, 6.0), favourite_hz=favourite)).loop_db for d in places]
    assert all(near >= far - 1e-9 for near, far in itertools.pairwise(loops))


@pytest.mark.parametrize(("hz", "grows"), [(2745.6, True), (2745.6 + 343.2, False)])
def test_only_a_whole_number_of_swings_helps_itself(hz: float, grows: bool):
    """A steady tone from outside goes round the loop: what the loudspeaker plays is the tone and its own echo of the turn before,
    ``y(t) = x(t) + g·y(t - τ)``, added up as pointers. In step it passes any bound; half a swing beside, the turns cancel in part."""
    gain = 1.0
    turn = 0.5 / 343.2
    pointer = 0j
    for _ in range(200):
        pointer = 1 + gain * pointer * complex(math.cos(math.tau * hz * turn), -math.sin(math.tau * hz * turn))
    assert (abs(pointer) > 100) is grows


def test_the_levels_keep_the_loudest_at_the_limit_and_let_the_others_fall_behind():
    f = engine.figures(PAGE)
    assert f.full_turns is not None
    before, after = engine.levels(PAGE, f.full_turns - 1), engine.levels(PAGE, f.full_turns)
    assert max(before) < 0 and max(after) == pytest.approx(0, abs=1e-12)
    late = engine.levels(PAGE, 40.0)
    assert late.index(max(late)) == f.swings - 1 and max(late) == pytest.approx(0, abs=1e-12)
    assert sorted(late)[-2] < -13
    assert set(engine.levels(PAGE, 0.0)) == {engine.START_DB}
    # A fading loop: 60 dB in the time the page gives.
    back = replace(PAGE, distance_m=2.0)
    g = engine.figures(back)
    assert g.fade_s is not None
    assert max(engine.levels(back, g.fade_s / g.turn_s)) == pytest.approx(engine.START_DB - 60, rel=1e-12)


def test_the_equipment_and_the_microphone_take_what_the_page_says():
    assert engine.loop_db(PAGE, 2500.0) - engine.loop_db(PAGE, 5000.0) == pytest.approx(6, rel=1e-12)
    assert engine.loop_db(PAGE, 2500.0) - engine.loop_db(PAGE, 625.0) == pytest.approx(24, rel=1e-12)
    assert (
        engine.figures(replace(PAGE, angle_deg=180.0)).pattern_db
        == -25
        == engine.figures(replace(PAGE, angle_deg=179.0)).pattern_db
    )
    assert engine.figures(replace(PAGE, angle_deg=180.0, pattern="omni")).pattern_db == 0
    # Half a decibel at 10 ms.
    assert 0.5 / 0.010 == 50


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"distance_m": 0.2}, "distance_m"),
        ({"distance_m": 6.1}, "distance_m"),
        ({"gain_db": math.nan}, "gain_db"),
        ({"angle_deg": 181.0}, "angle_deg"),
        ({"favourite_hz": 1000.0}, "favourite_hz"),
        ({"pattern": "eight"}, "pattern"),
    ],
)
def test_it_refuses_what_the_sliders_cannot_set(change: dict[str, float | str], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_time_or_a_tone_that_is_none():
    with pytest.raises(ValueError, match="turns"):
        engine.levels(PAGE, -1.0)
    with pytest.raises(ValueError, match="hz"):
        engine.loop_db(PAGE, 0.0)


def test_the_checks_hold():
    found = {r.key: r for r in results("feedbackhowl")}
    assert set(found) == {"spacing", "growth", "decay", "half_way", "from_the_side", "turns"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    # Three of them write the amplifier's setting rounded, and "1.2 s" for the 120 turns.
    assert {f"{found[key].setting['gain_db']:.1f}" for key in ("spacing", "growth", "decay", "turns")} == {"11.2"}
    assert found["turns"].measured * 0.010 == pytest.approx(1.2)


@pytest.mark.parametrize("code", CODES)
def test_the_sentences_give_the_engine_s_figures(code: str):
    words = _words(code)
    comma = code in ("es", "fr", "it", "hu")

    def said(number: str) -> str:
        return number.replace(".", ",") if comma else number

    for number in ("5.9", "11", "16"):
        assert said(number) in words["sweet"]["winner"]
    for number in ("2746", "2288", "2640"):
        assert number in words["sweet"]["moves"]
    assert "12 dB" in words["sweet"]["cures"]
    for number in ("1.46", "686", "2746"):
        assert said(number) in words["model"]["numbers"]
    assert "50 dB" in words["model"]["rate"]
    assert said("343.2") in words["computed"]["source"] and str(RANE_YEAR) in words["computed"]["source"]
    assert "−25 dB" in words["computed"]["pattern"] and "24 dB" in words["computed"]["fall"]
    assert "8000 Hz" in words["computed"]["chosen"]
