"""The pins that are music (the page ``musicbox``): the figures its texts state, the comb against every way of sharing the pins out, the
tunes against their letters, the refusals and the checks held to their words."""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import music_box as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/musicbox"
LANGUAGES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
TWINKLE = e.TUNES["twinkle"]
LETTERS = "CDEFGABc"


def _spelt(pins: tuple[int, ...]) -> str:
    placed = {pin // e.NOTES: LETTERS[pin % e.NOTES] for pin in pins}
    return "".join(placed.get(step, ".") for step in range(e.STEPS))


def _told(code: str) -> dict[str, dict[str, str]]:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


def _near(a: int, b: int, reach: int) -> bool:
    return any((a - b) % e.STEPS == k or (b - a) % e.STEPS == k for k in range(1, reach + 1))


def test_the_four_tunes_are_the_songs_they_are_called():
    assert {name: _spelt(pins) for name, pins in e.TUNES.items()} == {
        "twinkle": "CCGGAAG.FFEEDDC.",
        "jacques": "CDECCDECEFG.EFG.",
        "scale": "CDEFGABcBAGFEDC.",
        "roll": "G" * 16,
    }


def test_the_drum_has_128_places_and_2_to_the_128_tunes_a_number_of_39_digits():
    assert e.STEPS * e.NOTES == 128
    assert len(str(2**128)) == 39


def test_the_page_starts_with_a_turn_of_15_s_a_rest_of_1_s_and_six_spare_teeth():
    box = e.Box()
    assert (box.turn_s, box.rest_s, box.spare) == (15.0, 1.0, True)
    f = e.figures(box, TWINKLE)
    assert f.step_s == 0.9375 and f"{f.step_s:.2f}" == "0.94"
    assert (f.pins, f.teeth, f.spare, f.caught) == (14, 14, 6, 0)
    assert f.soonest_s == 0.9375
    assert e.comb(box, TWINKLE).teeth == (2, 2, 2, 2, 2, 2, 1, 1)


def test_without_spare_teeth_six_pins_meet_a_tooth_that_still_swings():
    made = e.comb(e.Box(spare=False), TWINKLE)
    assert made.teeth == (1,) * 8 and set(made.plucks) == {0}
    # The second of each pair: places 1, 3, 5, 9, 11 and 13.
    assert [pin // 8 for pin, caught in zip(TWINKLE, made.caught, strict=True) if caught] == [1, 3, 5, 9, 11, 13]


@pytest.mark.parametrize("turn", [16.0, 17.0, 22.5, 30.0])
def test_from_16_s_a_turn_on_eight_teeth_are_enough(turn: float):
    f = e.figures(e.Box(turn_s=turn, spare=False), TWINKLE)
    assert f.teeth == 8 and f.caught == 0
    assert e.figures(e.Box(turn_s=turn), TWINKLE).spare == 0
    assert e.figures(e.Box(turn_s=15.5), TWINKLE).spare == 6


def test_a_faster_drum_changes_no_pitch():
    slow, fast = (e.figures(e.Box(turn_s=turn), TWINKLE) for turn in (30.0, 15.0))
    assert slow.tones_hz == fast.tones_hz and slow.step_s == 2 * fast.step_s


def test_the_low_c_s_tooth_is_27_9_mm_long_the_high_one_s_19_7_which_is_29_percent_less():
    f = e.figures(e.Box(), ())
    assert [f"{f.tones_hz[k]:.1f}" for k in (0, -1)] == ["523.3", "1046.5"]
    assert [f"{f.lengths_mm[k]:.1f}" for k in (0, -1)] == ["27.9", "19.7"]
    assert e.THICK_M == 0.0005
    assert f"{100 * (1 - f.lengths_mm[-1] / f.lengths_mm[0]):.0f}" == "29"
    assert list(f.lengths_mm) == sorted(f.lengths_mm, reverse=True)
    # Turned back: the beam's own formula gives the note again.
    stiff = 0.0005 * math.sqrt(200e9 / (12 * 7900.0))
    assert 3.5160 / (2 * math.pi * (f.lengths_mm[5] / 1000) ** 2) * stiff == pytest.approx(880.0, rel=1e-12)


def test_the_fly_turns_869_times_a_turn_3478_times_a_minute():
    assert f"{e.GEARS:.0f}" == "869"
    assert f"{e.figures(e.Box(), ()).fly_rpm:.0f}" == "3478"
    # With the spring's wheel, Hammack's 2,400.
    assert f"{e.GEARS * 2.75:.0f}" == "2391"


def test_an_empty_drum_and_a_single_pin_wait_for_nothing():
    empty = e.figures(e.Box(), ())
    assert (empty.pins, empty.teeth, empty.caught, empty.soonest_s) == (0, 8, 0, None)
    one = e.figures(e.Box(turn_s=8.0, rest_s=1.5, spare=False), (127,))
    assert (one.caught, one.soonest_s) == (0, None)


def test_the_seam_counts_too():
    # The last place and the first are neighbours.
    pins = (3, 15 * 8 + 3)
    assert e.comb(e.Box(spare=False), pins).caught == (True, False)
    assert e.comb(e.Box(), pins).teeth[3] == 2
    assert e.figures(e.Box(), pins).soonest_s == 0.9375


def test_the_fullest_drum_of_the_page_takes_four_teeth_a_note():
    full = tuple(range(128))
    assert e.comb(e.Box(turn_s=8.0, rest_s=1.5), full).teeth == (4,) * 8


@pytest.mark.parametrize(
    ("turn", "rest", "reach"), [(15.0, 1.0, 1), (16.0, 1.0, 0), (8.0, 1.5, 2), (8.0, 0.5, 0), (30.0, 0.25, 0)]
)
def test_a_shared_comb_never_meets_a_pin_too_soon_and_has_no_tooth_too_many(turn: float, rest: float, reach: int):
    """Every set of places in a sample, against all ways of giving one tooth fewer."""
    box = e.Box(turn_s=turn, rest_s=rest)
    for bits in range(1, 2**16, 1013):
        track = [step for step in range(16) if bits >> step & 1]
        made = e.comb(box, tuple(step * 8 for step in track))
        assert not any(made.caught)
        for (a, i), (b, j) in itertools.combinations(zip(track, made.plucks, strict=True), 2):
            assert i != j or not _near(a, b, reach)
        assert set(made.plucks) == set(range(made.teeth[0]))
        assert _fewest(track, reach) == made.teeth[0]


def _fewest(track: list[int], reach: int) -> int:
    """By another way: the sets of pins a last tooth can take are tried whole, over all subsets."""
    whole = (1 << len(track)) - 1
    clash = [sum(1 << j for j, b in enumerate(track) if _near(a, b, reach)) for a in track]
    alone = [False] * (whole + 1)
    alone[0] = True
    for mask in range(1, whole + 1):
        low = (mask & -mask).bit_length() - 1
        rest = mask & (mask - 1)
        alone[mask] = alone[rest] and not clash[low] & rest
    reached, teeth = {whole}, 0
    while 0 not in reached:
        teeth += 1
        following = set()
        for left in reached:
            first = left & -left
            others = left ^ first
            sub = others
            while True:
                if alone[sub | first]:
                    following.add(others ^ sub)
                if not sub:
                    break
                sub = (sub - 1) & others
        reached = following
    return teeth


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"turn_s": 7.9}, "turn_s must be 8 to 30"),
        ({"turn_s": math.nan}, "turn_s"),
        ({"rest_s": 1.6}, "rest_s must be 0.25 to 1.5"),
    ],
)
def test_the_engine_refuses_a_box_the_page_cannot_set(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        e.Box(**change)


@pytest.mark.parametrize(
    ("pins", "says"),
    [((128,), "0 to 127"), ((-1,), "0 to 127"), ((3, 3), "each once"), ((9, 2), "in order"), ((0.5,), "whole")],
)
def test_the_engine_refuses_pins_that_are_none(pins: tuple[int, ...], says: str):
    with pytest.raises(ValueError, match=says):
        e.comb(e.Box(), pins)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("musicbox")}
    assert list(found) == ["fly", "high_c", "octave", "slow", "spare", "four"]
    assert [r.derived for r in found.values()] == [False, False, True, True, True, True]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [found[key].expected for key in ("fly", "slow", "spare", "four")] == [3600.0, 1.0625, 6.0, 4.0]
    assert f"{found['octave'].expected:.4f}" == "0.7071"
    assert f"{found['fly'].setting['turn_s']:.1f}" == "14.5"


@pytest.mark.parametrize("code", LANGUAGES)
def test_the_texts_state_these_figures(code: str):
    told = _told(code)
    page, cases = told["musicbox"], told["checks"]["cases"]["musicbox"]
    point = "." if code in ("de-CH", "en", "zh") else ","

    def has(text: str, *figures: str) -> None:
        for figure in figures:
            assert figure.replace(".", point) in text, (code, figure)

    has(page["model"]["when"], "0.94 s", "15 s")
    has(page["model"]["which"], "29")
    has(page["model"]["which_numbers"], "0.5 mm", "523.3 Hz", "27.9 mm", "1046.5 Hz", "19.7 mm")
    has(page["model"]["weights"], "18", "40")
    has(page["model"]["brake"], "869", "3478", "15 s")
    has(page["sweet"]["places"], "128", "39")
    has(page["sweet"]["spare"], "15 s", "0.94 s", "16 s", "1911")
    has(page["sweet"]["shift"], "36")
    has(cases["octave"]["step"], "0.7071")
    has(cases["slow"]["step"], "17 s / 16 = 1.0625 s")
    has(cases["spare"]["step"], "0.9375 s", "1.875 s")
    has(cases["four"]["step"], "0.5 s", "16")
    assert all("step" in cases[key] for key in ("octave", "slow", "spare", "four"))
