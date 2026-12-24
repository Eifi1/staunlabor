"""More keys, more thinking time (``reaction_choice.py``, the page ``choice``): every figure its prose
states, the run's trials, the line through the middle times and its bootstrap, the information of
lamps that light unequally often; the refusals; the checks."""

from __future__ import annotations

import math
from collections import Counter
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import reaction_choice as e

START = e.Chooser()
#: How many people Sleimen-Malkoun et al. (2013) measured: young and older adults, and in the pilot.
YOUNG_PEOPLE, OLDER_PEOPLE, PILOT_PEOPLE = 10, 14, 6


def test_the_measured_lines_are_the_papers() -> None:
    young, older = (e.fit(e.MEASURED_LAMPS, row) for row in (e.YOUNG_MS, e.OLDER_MS))
    assert f"{young.bit_ms:.0f}" == "77" and f"{young.start_ms:.0f}" == "317"
    # The paper's coefficients of determination: 0.97 and 0.99.
    assert f"{young.r2:.2f}" == "0.97" and f"{older.r2:.2f}" == "0.99"
    assert f"{e.fit(e.COUNTS, e.YOUNG_MS[:4]).bit_ms:.0f}" == "89"
    # What the prose gives of the young: 308 ms with one lamp, 569 with eight, 600 with sixteen.
    assert (e.YOUNG_MS[0], e.YOUNG_MS[3], e.YOUNG_MS[4]) == (308, 569, 600)
    assert e.MEASURED_LAMPS == (1, 2, 4, 8, 16)
    assert e.YOUNG_MS == (308, 384, 493, 569, 600) and e.OLDER_MS == (413, 526, 638, 808, 946)
    # The settings of the check cases: each line as it comes out.
    short = e.fit(e.COUNTS, e.YOUNG_MS[:4])
    assert (f"{short.start_ms:.1f}", f"{short.bit_ms:.1f}") == ("304.7", "89.2")
    assert (f"{older.start_ms:.1f}", f"{older.bit_ms:.1f}") == ("396.6", "134.8")


def test_a_line_over_the_number_itself_fits_worse_than_one_over_the_doublings() -> None:
    def scatter(xs: list[float], ys: tuple[float, ...]) -> float:
        x_mean, y_mean = sum(xs) / len(xs), sum(ys) / len(ys)
        both = sum((x - x_mean) * (y - y_mean) for x, y in zip(xs, ys, strict=True))
        return both**2 / sum((x - x_mean) ** 2 for x in xs) / sum((y - y_mean) ** 2 for y in ys)

    assert f"{scatter([float(n) for n in e.MEASURED_LAMPS], e.YOUNG_MS):.2f}" == "0.75"
    assert scatter([math.log2(n) for n in e.MEASURED_LAMPS], e.YOUNG_MS) == pytest.approx(
        e.fit(e.MEASURED_LAMPS, e.YOUNG_MS).r2
    )


def test_the_people_measured_are_as_many_as_the_prose_says() -> None:
    source = " ".join((e.__doc__ or "").split())
    assert f"had {YOUNG_PEOPLE} young and {OLDER_PEOPLE} older adults" in source
    assert PILOT_PEOPLE == 6 and "a pilot with six young adults" in source


def test_the_pilots_numbers_are_the_pages_start() -> None:
    assert e.DIRECT == (START.start_ms, START.bit_ms) == (300, 31)
    assert e.OPPOSITE_BIT_MS == 68 and e.LAG_MS == 80


def test_every_doubling_costs_the_same() -> None:
    times = [e.figures(replace(START, lamps=n)).time_ms for n in (1, 2, 4, 8, 16)]
    assert times == [300, 331, 362, 393, 424]


def test_a_lamp_that_lights_more_often_carries_less_information() -> None:
    f = e.figures(replace(START, lean=0.8))
    assert f"{100 * f.favourite:.1f}" == "82.5" and f"{100 * f.other:.1f}" == "2.5"
    assert f"{f.bits:.2f}" == "1.16" and f.equal_bits == 3
    assert f"{f.time_ms:.0f}" == "336" and f.equal_ms == 393
    row = [e.figures(replace(START, lean=k / 20)).bits for k in range(21)]
    assert row == sorted(row, reverse=True) and row[0] == 3 and row[-1] == 0


@pytest.mark.parametrize("lamps", range(1, 17))
@pytest.mark.parametrize("lean", [0.0, 0.3, 1.0])
def test_the_shares_add_up_and_the_information_is_never_more_than_with_all_alike(lamps: int, lean: float) -> None:
    c = e.Chooser(lamps=lamps, lean=lean)
    parts = e.shares(c)
    assert len(parts) == lamps and sum(parts) == pytest.approx(1)
    assert -1e-12 <= e.bits(parts) <= math.log2(lamps) + 1e-12


def test_eight_lamps_take_three_questions_and_one_after_another_four_and_a_half_looks() -> None:
    assert [e.halvings(n) for n in (1, 2, 4, 8, 16)] == [0, 1, 2, 3, 4]
    assert (e.one_by_one(8), e.one_by_one(16)) == (4.5, 8.5)


@pytest.mark.parametrize("repeats", e.REPEATS)
@pytest.mark.parametrize("seed", [0, 1952, 2**32 - 1])
def test_a_run_has_four_blocks_with_two_trials_each_that_do_not_count(seed: int, repeats: int) -> None:
    trials = e.session(seed, repeats)
    assert e.PRACTICE == 2 and len(trials) == 4 * (2 + repeats)
    blocks = [trials[k : k + 2 + repeats] for k in range(0, len(trials), 2 + repeats)]
    assert sorted(block[0].lamps for block in blocks) == [1, 2, 4, 8]
    for block in blocks:
        assert len({t.lamps for t in block}) == 1
        assert [t.counts for t in block] == [False] * 2 + [True] * repeats
    assert all(0 <= t.lamp < t.lamps and 800 <= t.wait_ms < 1800 for t in trials)


def test_the_lamps_are_drawn_evenly_and_the_blocks_come_in_every_order() -> None:
    drawn = Counter(t.lamp for seed in range(400) for t in e.session(seed, 16) if t.lamps == 8)
    assert len(drawn) == 8 and max(drawn.values()) < 1.15 * min(drawn.values())
    orders = {tuple(t.lamps for t in e.session(seed, 8)[::10]) for seed in range(400)}
    assert len(orders) == 24


def test_the_opposite_key_lies_through_the_middle() -> None:
    assert [e.key_for(k, 4, True) for k in range(4)] == [3, 2, 1, 0]
    assert e.key_for(5, 8, True) == 2 and e.key_for(5, 8, False) == 5 and e.key_for(0, 1, True) == 0


def _answers(times: dict[int, list[float]], missed: int = 0) -> list[e.Answer]:
    out = [e.Answer(n, True, ms) for n, row in times.items() for ms in row]
    return out + [e.Answer(8, False, 1.0)] * missed


def test_a_run_counts_right_answers_only_and_needs_three_at_every_number() -> None:
    times = {1: [300.0, 310, 290], 2: [340.0, 350, 330], 4: [380.0, 390, 370], 8: [420.0, 430, 410]}
    found = e.compare(_answers(times, missed=2))
    assert [(b.lamps, b.right, b.wrong, b.median_ms) for b in found.blocks] == [
        (1, 3, 0, 300),
        (2, 3, 0, 340),
        (4, 3, 0, 380),
        (8, 3, 2, 420),
    ]
    assert found.line is not None and found.low_ms is not None and found.high_ms is not None
    assert (found.line.start_ms, found.line.bit_ms, found.line.r2) == pytest.approx((300, 40, 1))
    assert 30 <= found.low_ms < 40 < found.high_ms <= 50
    few = e.compare(_answers({**times, 4: [380.0, 390]}))
    assert few.line is None and few.low_ms is None and few.blocks[2].median_ms == 385
    assert e.compare([]).blocks[0].median_ms is None


def test_the_line_is_the_nearest_one() -> None:
    times = (300.0, 340.0, 410.0, 450.0)
    line = e.fit(e.COUNTS, times)
    # By hand: (3·(450 − 300) + (410 − 340))/10, through the middle of all four.
    assert (line.bit_ms, line.start_ms) == pytest.approx((52, 297))

    def off(start: float, slope: float) -> float:
        return sum((y - start - slope * math.log2(n)) ** 2 for n, y in zip(e.COUNTS, times, strict=True))

    best = off(line.start_ms, line.bit_ms)
    assert all(off(line.start_ms + i, line.bit_ms + j) > best for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j)
    assert e.fit(e.COUNTS, (400.0,) * 4) == e.Line(400, 0, 1)


def test_what_a_single_short_run_can_say() -> None:
    """Of 100 runs of the model's visitor, whose doubling costs 31 ms, 34 with eight trials a block could not
    tell the slope from none; with sixteen, 9."""
    for repeats, unsure in ((8, 34), (16, 9)):
        found = [e.compare(e.take(START, seed, repeats), seed) for seed in range(1, 101)]
        assert sum(f.low_ms is not None and f.low_ms <= 0 for f in found) == unsure


def test_the_models_visitor_strays_no_further_than_said_and_never_errs() -> None:
    answers = e.take(replace(START, bit_ms=77), 7, 16)
    assert len(answers) == 64 and all(a.right for a in answers) and e.SCATTER_MS == 150
    assert all(abs(a.ms - 300 - 77 * math.log2(a.lamps)) <= 150 for a in answers)
    assert min(a.ms for a in e.take(e.Chooser(start_ms=100, bit_ms=0), 3, 50)) >= 0


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"lamps": 0}, "1 to 16"),
        ({"lamps": 17}, "1 to 16"),
        ({"lamps": 2.0}, "1 to 16"),
        ({"lamps": True}, "1 to 16"),
        ({"lean": -0.1}, "preferred"),
        ({"lean": 1.1}, "preferred"),
        ({"start_ms": 99.0}, "100 to 600"),
        ({"start_ms": math.nan}, "100 to 600"),
        ({"bit_ms": 201.0}, "naught to 200"),
        ({"bit_ms": -1.0}, "naught to 200"),
    ],
)
def test_the_model_refuses_what_is_out_of_bounds(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(START, **change)  # type: ignore[arg-type]


def test_the_run_refuses_what_makes_no_run() -> None:
    for repeats in (0, 2, 51, True):
        with pytest.raises(ValueError, match="3 to 50"):
            e.session(1, repeats)
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="32 bits"):
            e.session(seed, 8)
    with pytest.raises(ValueError, match="no times"):
        e.median([])
    for lamps, times in (((4, 4), (1.0, 2.0)), ((1, 2), (1.0,)), ((0, 2), (1.0, 2.0)), ((), ())):
        with pytest.raises(ValueError, match="two numbers of lamps"):
            e.fit(lamps, times)


def test_the_checks_hold() -> None:
    found = {r.key: r for r in results("choice")}
    assert list(found) == ["young", "short", "older", "coin", "eight"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert {k for k, r in found.items() if r.derived} == {"eight"}
    assert f"{found['coin'].expected:.4f}" == "0.8816" and found["eight"].expected == 393
