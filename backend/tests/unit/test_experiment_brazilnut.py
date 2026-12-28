"""The Brazil nut in the shaken jar: no disc ever overlaps another, a shake lifts and a fall only lowers, the survey against heaps shaken
anew, the checks, and every figure the page's texts state."""

from __future__ import annotations

import math
import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import shaken_nuts as jar
from tests.unit.written_files import words_of

PAGE = jar.Setup()


def _to_the_top(setup: jar.Setup, most: int = 400) -> jar.Heap:
    heap = jar.start(setup)
    while heap.top is None and heap.shakes < most:
        jar.shake(heap, setup)
    return heap


def _overlap(heap: jar.Heap, size: float) -> float:
    """By how much any two discs, or a disc and a wall, overlap at most."""
    r = [size / 2] + [0.5] * (len(heap.x) - 1)
    pairs = [
        r[i] + r[j] - math.dist((heap.x[i], heap.y[i]), (heap.x[j], heap.y[j])) for i in range(len(r)) for j in range(i)
    ]
    walls = [max(r[i] - heap.x[i], heap.x[i] + r[i] - jar.BOX, r[i] - heap.y[i]) for i in range(len(r))]
    return max(*pairs, *walls)


@pytest.mark.parametrize("size", [1.0, 1.75, 3.0, 4.0])
def test_a_hundred_grains_and_a_nut_lie_in_the_jar_without_overlap(size: float) -> None:
    setup = jar.Setup(size, 2.0, 5)
    heap = jar.start(setup)
    assert len(heap.x) == 101 and heap.calm and heap.shakes == 0
    assert heap.y[0] == size / 2
    assert heap.tries == [0, 0]
    for rounds in (1, 10, 200):
        jar.advance(heap, setup, rounds)
        assert _overlap(heap, size) <= 1e-9


def test_a_shake_lifts_everything_alike_and_a_fall_only_lowers() -> None:
    heap = jar.start(PAGE)
    before = list(heap.y)
    jar.advance(heap, PAGE, 1)
    assert heap.shakes == 1
    assert all(b + 1 - 0.5 * 20 <= y <= b + 1 for y, b in zip(heap.y, before, strict=True))
    lifted = list(heap.y)
    jar.advance(heap, PAGE, 3)
    assert heap.shakes == 1 and all(y <= b for y, b in zip(heap.y, lifted, strict=True))
    jar.shake(heap, PAGE)
    assert heap.calm and len(heap.under) == heap.shakes + 1 == 2


def test_the_draws_are_mulberry32s() -> None:
    # Its published first number from seed 1.
    assert jar._draw(jar.Heap([], [], 1)) == pytest.approx(0.6270739405881613, rel=1e-15)


def test_the_figures_count_what_lies_there() -> None:
    heap = jar.start(PAGE)
    assert jar.figures(heap, PAGE) == jar.HeapFigures(0.0, 0, False, None, None)
    while heap.top is None:
        jar.shake(heap, PAGE)
    shown = jar.figures(heap, PAGE)
    assert shown.on_top and heap.top == heap.shakes == 35
    assert shown.under == heap.y[0] - 1.5
    assert shown.below == sum(y < heap.y[0] - 1.5 for y in heap.y[1:]) == 84
    # The surface is the mean upper edge of the ten highest grains.
    assert heap.surface[-1] == pytest.approx(statistics.mean(sorted(heap.y[1:])[-10:]) + 0.5, rel=1e-12)
    assert heap.y[0] + 1.5 >= heap.surface[-1]
    assert shown.nut_of_100 == 100 * heap.moves[0] / heap.tries[0]
    assert shown.grain_of_100 == 100 * heap.moves[1] / heap.tries[1]


def test_once_up_a_nut_of_three_grains_stays_up() -> None:
    heap = _to_the_top(PAGE)
    for _ in range(100):
        jar.shake(heap, PAGE)
        assert jar.figures(heap, PAGE).on_top


@pytest.mark.parametrize(("lift", "size", "seed"), [(1.0, 2.0, 4), (1.0, 4.0, 7), (0.5, 3.0, 2), (0.5, 1.5, 1)])
def test_a_surveyed_heap_shaken_anew_takes_the_surveyed_shakes(lift: float, size: float, seed: int) -> None:
    row = jar.SHAKES_TO_TOP[jar.LIFTS.index(lift)][jar.SIZES.index(size)]
    assert _to_the_top(jar.Setup(size, lift, seed)).top == row[seed - 1]


def test_an_equal_disc_seldom_gets_to_the_top() -> None:
    assert len(jar.EQUAL_TO_TOP) == 10 and jar.EQUAL_SHAKES == 400
    assert sum(top is not None for top in jar.EQUAL_TO_TOP) == 2
    # The one that was up soonest.
    assert _to_the_top(jar.Setup(1.0, 1.0, 9)).top == jar.EQUAL_TO_TOP[8] == 265


def test_wider_nuts_are_up_sooner_and_every_surveyed_one_gets_there() -> None:
    means = [[jar.mean(ten) for ten in sizes] for sizes in jar.SHAKES_TO_TOP]
    assert [[round(m) for m in row] for row in means] == [[149, 92, 68, 59, 52, 49], [84, 45, 40, 35, 26, 26]]
    # A gentler shake takes longer at every width; from 3.5 to 4 at the strong one there is no difference any more.
    assert all(gentle > strong for gentle, strong in zip(*means, strict=True))
    ten = jar.SHAKES_TO_TOP[1][0]
    assert jar.scatter(ten) == pytest.approx(statistics.stdev(ten), rel=1e-12)


def test_the_nut_finds_room_to_sink_less_often_than_a_grain() -> None:
    nut, grain = [0, 0], [0, 0]
    for seed in range(1, 11):
        heap = _to_the_top(replace(PAGE, seed=seed))
        for kept, kind in ((nut, 0), (grain, 1)):
            kept[0] += heap.moves[kind]
            kept[1] += heap.tries[kind]
    # "etwa jeder zehnte Versuch", "von 100 Versuchen nur etwa 7".
    assert round(100 * grain[0] / grain[1]) == 10
    assert round(100 * nut[0] / nut[1]) == 7


def test_a_grain_holds_a_wide_nut_up_and_an_equal_disc_not() -> None:
    assert jar.held(1, 1) == 0
    assert round(jar.held(2, 1), 2) == 0.62 and round(jar.held(3, 1), 2) == 0.73
    # Right under it the nut lies a whole grain high; where the two touch on the floor, not at all.
    assert jar.held(3, 0) == 1 and jar.held(3, math.sqrt(3)) == pytest.approx(0, abs=1e-12)
    for aside in (-0.1, 1.8):
        with pytest.raises(ValueError, match="does not hold"):
            jar.held(3, aside)


def test_a_grain_fits_between_three_nuts_only_from_six_and_a_half_on() -> None:
    # The gap's width between three discs of width 1 that touch: 2/√3 − 1.
    assert jar.sieve_size() == pytest.approx(1 / (2 / math.sqrt(3) - 1), rel=1e-12)
    assert round(jar.sieve_size(), 2) == 6.46 > jar.SIZE[1]


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("brazilnut")}
    assert list(found) == ["top", "double", "sieve", "alone", "held"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if not r.derived] == ["top", "double", "sieve"]
    assert round(found["alone"].expected, 3) == 0.241 and round(found["held"].measured, 3) == 0.732
    # A grain alone, with nine grain widths to wander in.
    assert round(0.25 * (1 - 0.5 / (2 * 9)), 3) == 0.243


@pytest.mark.parametrize(
    "change",
    [{"size": 0.9}, {"size": 4.1}, {"size": math.nan}, {"lift": 0.2}, {"lift": 2.1}, {"seed": -1}, {"seed": 2**32}],
)
def test_it_refuses_what_is_no_setting(change: dict[str, float]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language: str, comma: bool) -> None:
    everything = words_of(language)["experiments"]
    words = everything["brazilnut"]

    def stated(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["view_jar"], "100")
    stated(words["sweet"]["tries"], "100", "7")
    stated(words["sweet"]["sizes"], "1.5")
    stated(words["model"]["not_sieve"], "1.5")
    stated(words["sweet"]["rolls"], "1993")
    stated(words["sweet"]["scan"], "2021")
    assert jar.SCAN_CYCLES == (70, 150)
    stated(words["model"]["intro"], "1987")
    stated(words["computed"]["other"], "1992")
    assert jar.OTHER_MODEL_SIZE == 2.8
    stated(words["symbols"]["delta"], "0.5")
    assert jar.REACH == 0.5 and jar.BOX == 10 and jar.GRAINS == 100
    checks = everything["checks"]["cases"]["brazilnut"]
    stated(checks["sieve"]["title"], "6.46")
    stated(checks["alone"]["why"], "0.243")
    stated(checks["alone"]["step"], "0.25", "28", "0.241")
    stated(checks["held"]["title"], "0.73")
    stated(checks["held"]["step"], "1.732", "0.732")
