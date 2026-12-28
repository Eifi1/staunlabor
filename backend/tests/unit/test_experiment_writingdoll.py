"""The machine that writes (the page ``writingdoll``): the figures its texts state, the W reckoned by hand, what a round tip can and
cannot follow, the status line's cases, the refusals, the sources' numbers and the check cases."""

import itertools
import json
import math
from collections.abc import Sequence
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import writingdoll as checks
from staunlabor.domain.experiments import cam_writer as engine
from staunlabor.domain.experiments.cam_writer import Machine, Setup, WriterFigures, figures, word, work

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/writingdoll"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()


def shown(setup: Setup) -> WriterFigures:
    return figures(setup, work(word(setup.shape), setup))


def test_the_page_starts_with_hi_alone_on_discs_of_thirty_millimetres() -> None:
    assert (PAGE.base_mm, PAGE.tip_mm, PAGE.pieces, PAGE.shape) == (30, 1, 1, "hi")
    f = shown(PAGE)
    assert f"{f.way_mm:.0f} {f.room_mm:.0f} {f.steepest_deg:.0f}" == "161 188 34"
    assert f.furthest_mm < 0.1 and f.dragged == 0


def test_eight_pieces_on_a_disc_round_the_corners_and_forty_leave_a_scrawl() -> None:
    eight, forty = shown(replace(PAGE, pieces=8)), shown(replace(PAGE, pieces=40))
    assert f"{eight.room_mm:.0f} {eight.steepest_deg:.0f} {eight.furthest_mm:.1f}" == "24 80 3.5"
    assert eight.dragged == 0
    assert f"{forty.room_mm:.1f} {forty.furthest_mm:.0f}" == "4.7 19"
    assert forty.dragged == 1


def test_from_fifteen_pieces_on_the_pen_never_leaves_the_paper() -> None:
    dragged = [shown(replace(PAGE, pieces=n)).dragged for n in range(1, 41)]
    assert all(share == 0 for share in dragged[:9])
    # Every case of the status line comes up on the way.
    assert all(0 < share < 1 for share in dragged[9:14])
    assert all(share == 1 for share in dragged[14:])


def test_the_largest_disc_and_the_finest_tip_still_miss_by_2_4_mm_with_forty() -> None:
    f = shown(Setup(base_mm=60, tip_mm=0.2, pieces=40))
    assert f"{f.furthest_mm:.1f}" == "2.4" and f.dragged == 0


@pytest.mark.parametrize("shape", engine.SHAPES)
def test_more_pieces_smaller_discs_and_blunter_tips_all_write_worse(shape: str) -> None:
    at = Setup(pieces=8, shape=shape)
    here = shown(at).furthest_mm
    assert shown(replace(at, pieces=16)).furthest_mm > here
    assert shown(replace(at, base_mm=20)).furthest_mm > here
    assert shown(replace(at, tip_mm=2)).furthest_mm > here


@pytest.mark.parametrize("setup", [PAGE, Setup(pieces=12, shape="a"), Setup(15, 2, 40, "w")])
def test_the_tip_rests_on_the_rim_and_only_ever_falls_short_outwards(setup: Setup) -> None:
    for disc in work(word(setup.shape), setup).discs:
        for meant, rim, felt in zip(disc.meant, disc.rim, disc.felt, strict=True):
            # Not above where it should be, and never less than its own radius over the rim.
            assert felt <= meant + 1e-9
            assert felt >= rim + setup.tip_mm - 1e-9
        # The lowest places are reached.
        assert min(disc.felt) == pytest.approx(min(disc.meant))


def test_a_valley_is_followed_where_a_peak_of_the_same_shape_is_lost() -> None:
    m = Machine(pieces=20)
    bump = [2 * max(0.0, 1 - abs(j - 300) / 60) for j in range(engine.PLACES)]

    def lost(radii: Sequence[float]) -> float:
        """At the bump's end, place 300."""
        return radii[300] - engine.rest(m, engine.cut(m, radii))[300]

    assert lost([33 + b for b in bump]) > 0.5
    assert lost([35 - b for b in bump]) == pytest.approx(0, abs=1e-9)


def test_the_w_is_a_hundred_millimetres_in_strokes_of_seventeen() -> None:
    (stroke,) = word("w")
    assert [math.dist(a, b) for a, b in itertools.pairwise(stroke)] == [17] * 4
    f = shown(Setup(shape="w"))
    assert (f.way_mm, f"{f.largest_mm:.1f}", f"{f.steepest_deg:.1f}") == (100, "40.7", "14.9")
    assert f"{4 / 30 / (2 * math.pi * 0.08):.3f}" == "0.265"
    assert f"{8 * 4 / 30 / (2 * math.pi * 0.08):.2f}" == "2.12"
    slope = 5 / 65 * 8 / (2 * math.pi * 0.17)
    assert f"{slope:.3f} {math.hypot(1, slope) - 1:.3f}" == "0.576 0.154"
    # It is the third disc that is steepest; the hand's two climb less.
    setup = Setup(shape="w")
    across, up, lift = (engine.steepness(setup, disc.meant) for disc in work(word("w"), setup).discs)
    assert lift > max(across, up)


def test_twice_the_pieces_double_the_tangent() -> None:
    radii = work(word("hi"), PAGE).discs[1].meant
    assert engine.steepness(Machine(pieces=2), radii) == pytest.approx(2 * engine.steepness(Machine(), radii))


def test_the_lever_the_lift_and_the_places_are_those_the_page_names() -> None:
    assert (engine.LEVER, engine.LIFT_MM, engine.TOUCH_MM, engine.PLACES) == (3, 4, 1, 600)


def test_a_drawing_that_closes_never_lifts_the_pen() -> None:
    square = [[(0.0, 0.0), (20.0, 0.0), (20.0, 20.0), (0.0, 20.0), (0.0, 0.0)]]
    done = work(square, PAGE)
    assert all(p.lift == 0 for p in done.meant)
    assert figures(PAGE, done).dragged == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"base_mm": 14.9}, "base_mm must be 15 to 60"),
        ({"base_mm": math.nan}, "base_mm must be 15 to 60"),
        ({"tip_mm": 2.1}, "tip_mm must be 0.2 to 2"),
        ({"pieces": 0}, "whole number from 1 to 40"),
        ({"pieces": 1.5}, "whole number from 1 to 40"),
        ({"pieces": True}, "whole number from 1 to 40"),
    ],
)
def test_it_refuses_a_machine_out_of_bounds(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Machine(**change)  # type: ignore[arg-type]


@pytest.mark.parametrize(
    ("strokes", "says"),
    [
        ([], "2 to 1500 points"),
        ([[(0, 0), (9, 9)], []], "none is empty"),
        ([[(0, 0)] * 1501], "2 to 1500 points"),
        ([[(0, 0), (61, 9)]], "on the paper"),
        ([[(0, 0), (math.nan, 9)]], "on the paper"),
        ([[(0, 0), (1, 1)]], "at least 5.0 mm"),
    ],
)
def test_it_refuses_a_drawing_it_cannot_cut(strokes: engine.Strokes, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        work(strokes, PAGE)


def test_it_refuses_a_word_it_does_not_have() -> None:
    with pytest.raises(ValueError, match="the words are hi, a, w"):
        word("b")


def test_the_checks_hold_and_have_the_values_the_docs_state() -> None:
    held = {r.key: r for r in results("writingdoll")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    assert [r.key for r in held.values() if r.derived] == ["steepest", "crowded", "corner", "room"]
    said = {"largest": "40.67", "steepest": "14.86", "crowded": "64.77", "corner": "0.47", "room": "4.71"}
    assert {key: f"{r.measured:.2f}" for key, r in held.items()} == said
    assert f"{held['corner'].expected:.2f}" == "0.46"


#: What the page tells of the doll beside the check cases, verbatim: English Wikipedia's "Jaquet-Droz automata", and the Long Now
#: Foundation's "A 240 Year Old Programmable Computer Boy" on the wheel.
TOLD = (
    "three doll automata built between 1768 and 1774 by Pierre Jaquet-Droz, his son Henri-Louis, and Jean-Frédéric Leschot",
    "They are considered to be among the remote ancestors of modern computers.",
    "He uses a goose feather to write",
    "The writer is 70 cm (2 ft 4 in) tall.",
    "The wheel that controlled the cams was made up of letters that could be removed, and then replaced and reordered.",
)


def test_the_sources_have_the_numbers_the_page_tells() -> None:
    quotes = " ".join([source.quote for case in checks.CASES for source in case.sources] + list(TOLD))
    for said in ("1768 and 1774", "70 cm", "goose feather", "up to 40 letters", "for each letter", "removed"):
        assert said in quotes


@pytest.mark.parametrize("code", CODES)
def test_the_figures_stand_in_every_language(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf8")
    words = json.loads(text)["experiments"]["writingdoll"]

    def has(said: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if code in ("es", "fr", "it", "hu") else number) in said, (
                f"{code}: {number}"
            )

    has(words["at"]["doll"], "70", "1768", "1774")
    has(words["model"]["intro"], "161")
    has(words["model"]["numbers"], "30", "188", "34", "0.1", "24", "80", "3.5", "4.7", "19")
    has(words["model"]["lift"], "4", "1")
    has(words["model"]["history"], "40")
    has(words["computed"]["places"], "600")
    has(words["sweet"]["room"], "3.5", "15")
    has(words["sweet"]["letters"], "60", "0.2", "2.4")
