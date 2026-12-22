"""All the lights on: the engine against the mathematics its page states.

Every figure in the page's catalogue sentences is asserted here: pressing is
adding, twice is none and the order immaterial; the page's first start from the
seed 5, lamps 3 and 5 on, keys 2, 4 and 6 to all on and the other four to all
off; seven lamps, all 128 starts in one way each, the five keys that switch one
lamp alone three times and every other twice; six lamps, 16 of 64 starts in
four ways, four keys that change nothing; every ring from 3 to 30, ``d = 2``
exactly where three divides the lamps; the seven lamps' presses to all on,
1, 7, 21, 35, 35, 21, 7, 1, and with either goal never more than three, 2.41
on average; the 5 × 5 grid, rank 23, 2²³ = 8,388,608 of 33,554,432 starts,
four ways each, Anderson and Feil's vectors, their ``f`` in 6 presses and ``g``
not at all, all on to all off in 15, the most any start needs; the grids from
2 × 2 to 9 × 9 against their table and OEIS; all on always reachable from all
off; Theorem 1's test against the elimination; the dearest board's size; the
generator; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import lights_figures, lights_out, sorting

pytestmark = pytest.mark.unit

RING7 = lights_out.Board()
RING6 = lights_out.Board(size=6)
GRID5 = lights_out.Board(shape="grid", size=5)

#: Anderson and Feil's vectors, row by row (p. 301–302).
_F = "0100000100010100110110000"
_G = "1001000100011010100010000"
_RF = "0011000001000010100010000"
_N1 = "0111010101110111010101110"
_N2 = "1010110101000001010110101"


def _bits(text: str) -> tuple[int, ...]:
    return tuple(int(ch) for ch in text)


def _pressed(board: lights_out.Board, start: tuple[int, ...], keys: tuple[int, ...]) -> tuple[int, ...]:
    """The lamps after pressing the keys marked 1 in ``keys`` once each, in order."""
    lamps = start
    for key, v in enumerate(keys):
        if v:
            lamps = lights_out.press(board, lamps, key)
    return lamps


def _all(n: int) -> list[tuple[int, ...]]:
    return [tuple(p) for p in itertools.product((0, 1), repeat=n)]


def test_pressing_adds_a_key_s_pattern_twice_is_none_and_the_order_does_not_matter():
    start = lights_out.deal(RING7, lights_out.EXHIBIT_SEED)
    assert lights_out.press(RING7, lights_out.press(RING7, start, 3), 3) == start
    rng = random.Random(1)
    presses = [rng.randrange(7) for _ in range(12)]
    ends = set()
    for _ in range(20):
        rng.shuffle(presses)
        lamps = start
        for key in presses:
            lamps = lights_out.press(RING7, lamps, key)
        ends.add(lamps)
    assert len(ends) == 1, "every order of the same presses"
    odd = tuple(presses.count(k) % 2 for k in range(7))
    assert ends == {_pressed(RING7, start, odd)}, "only the keys pressed an odd number of times count"
    assert lights_out.reach(RING7, 0) == (0, 1, 6) and lights_out.reach(lights_out.Board(size=3), 1) == (0, 1, 2)
    assert lights_out.reach(GRID5, 0) == (0, 1, 5) and lights_out.reach(GRID5, 12) == (7, 11, 12, 13, 17)


def test_the_page_s_first_start_lamps_3_and_5_on_lit_by_keys_2_4_6_put_out_by_the_other_four():
    start = lights_out.deal(RING7, lights_out.EXHIBIT_SEED)
    assert lights_out.EXHIBIT_SEED == 5 and start == (0, 0, 1, 0, 1, 0, 0)
    on = lights_figures(RING7, start, "on")
    off = lights_out.figures(RING7, start, "off")
    assert on.lit == 2 and on.keys == (1, 3, 5) and on.presses == 3 and on.other_presses == 4
    assert off.keys == (0, 2, 4, 6) and off.presses == 4
    assert on.solvable and on.ways == 1 and on.rank == 7 and on.quiet == 0 and on.share == 1.0


def test_seven_lamps_all_128_starts_each_in_one_way_and_five_keys_switch_one_lamp_alone():
    shown = lights_out.figures(RING7, (0,) * 7, "on")
    assert 2**shown.rank == 128 and shown.ways == 1
    keys = {lights_out.solve(RING7, s, "on") for s in _all(7)}
    assert None not in keys and len(keys) == 128, "every start its own keys"
    for lamp in range(7):
        alone = lights_out.alone(RING7, lamp)
        assert alone is not None and sum(alone) == 5
        assert {k for k in range(7) if not alone[k]} == {(lamp - 2) % 7, (lamp + 2) % 7}
        counts = lights_out.switched(RING7, alone)
        assert counts[lamp] == 3 and all(c == 2 for i, c in enumerate(counts) if i != lamp)


def test_six_lamps_16_of_64_starts_in_four_ways_and_four_keys_change_nothing():
    shown = lights_out.figures(RING6, (1, 0, 0, 0, 0, 0), "on")
    assert not shown.solvable and shown.ways == 0 and shown.keys is None and shown.presses is None
    assert shown.rank == 4 and shown.quiet == 2 and shown.share == 0.25
    assert sum(lights_out.solve(RING6, s, "on") is not None for s in _all(6)) == 16
    assert lights_out.figures(RING6, (0,) * 6, "on").ways == 4
    quiet = lights_out.reduce(RING6).quiet
    assert quiet[0] == (1, 1, 0, 1, 1, 0)
    assert lights_out.switched(RING6, quiet[0]) == (2,) * 6, "four keys, every lamp twice"
    assert lights_out.alone(RING6, 0) is None, "no lamp alone"


@pytest.mark.parametrize("n", range(lights_out.RING_FEWEST, lights_out.RING_MOST + 1))
def test_a_ring_has_two_quiet_patterns_exactly_where_three_divides_its_lamps(n: int):
    ring = lights_out.Board(size=n)
    d = n - lights_out.reduce(ring).rank
    assert d == (2 if n % 3 == 0 else 0)
    assert lights_out.figures(ring, (0,) * n, "on").share == (0.25 if n % 3 == 0 else 1.0)


def test_all_on_takes_0_to_7_presses_from_1_7_21_35_35_21_7_1_starts_either_goal_never_more_than_three():
    to_on, nearer = [], []
    for s in _all(7):
        shown = lights_out.figures(RING7, s, "on")
        assert shown.presses is not None and shown.other_presses is not None
        assert shown.presses + shown.other_presses == 7, "the keys left out"
        to_on.append(shown.presses)
        nearer.append(min(shown.presses, shown.other_presses))
    assert [to_on.count(k) for k in range(8)] == [math.comb(7, k) for k in range(8)] == [1, 7, 21, 35, 35, 21, 7, 1]
    assert max(nearer) == 3 and sum(nearer) / 128 == 2.40625 and f"{sum(nearer) / 128:.2f}" == "2.41"
    for n in (5, 9, 12):
        ring = lights_out.Board(size=n)
        everything = (1,) * n
        assert lights_out.switched(ring, everything) == (3,) * n, "every key: every lamp three times"


def test_five_by_five_has_rank_23_a_quarter_of_its_starts_four_ways_each():
    red = lights_out.reduce(GRID5)
    assert red.rank == 23 and len(red.quiet) == 2
    shown = lights_out.figures(GRID5, _bits(_F), "off")
    assert shown.share == 0.25 and shown.ways == 4 and shown.quiet == 2
    assert 2**23 == 8_388_608 and 2**25 == 33_554_432


def test_anderson_and_feil_s_vectors_are_quiet_f_takes_6_presses_and_g_none():
    for n in (_N1, _N2):
        assert all(c % 2 == 0 for c in lights_out.switched(GRID5, _bits(n))), "quiet"
    assert _pressed(GRID5, (0,) * 25, _bits(_RF)) == _bits(_F), "Rf makes f"
    f = lights_out.figures(GRID5, _bits(_F), "off")
    assert f.presses == 6 and f.keys == tuple(i for i, ch in enumerate(_RF) if ch == "1")
    g = lights_out.figures(GRID5, _bits(_G), "off")
    assert not g.solvable and g.presses is None and g.other_presses is None
    dot = sum(a & b for a, b in zip(_bits(_G), _bits(_N2), strict=True)) % 2
    assert dot == 1, "g is not perpendicular to n₂"


def _most_presses_five_by_five() -> int:
    """The most presses any 5 × 5 start needs: over every key set ``x``, the
    fewest of ``x``, ``x + n₁``, ``x + n₂`` and ``x + n₁ + n₂``, counted by how
    many of ``x``'s keys fall where ``n₁``, ``n₂``, both or neither press."""
    n1, n2 = _bits(_N1), _bits(_N2)
    sizes = [sum(1 for i in range(25) if (n1[i], n2[i]) == cls) for cls in ((0, 0), (1, 0), (0, 1), (1, 1))]
    w1, w2, w3 = sum(n1), sum(n2), sum(a ^ b for a, b in zip(n1, n2, strict=True))
    most = 0
    for a, b, c, e in itertools.product(*(range(s + 1) for s in sizes)):
        w = a + b + c + e
        most = max(most, min(w, w + w1 - 2 * (b + e), w + w2 - 2 * (c + e), w + w3 - 2 * (b + c)))
    return most


def test_all_on_to_all_off_on_five_by_five_takes_15_the_most_any_start_needs():
    shown = lights_out.figures(GRID5, (1,) * 25, "off")
    assert shown.presses == 15 and shown.ways == 4
    assert _most_presses_five_by_five() == 15


def test_the_grids_from_two_to_nine_meet_the_table_and_oeis():
    quiet = [lights_out.Board(shape="grid", size=n) for n in range(2, 10)]
    assert [b.size**2 - lights_out.reduce(b).rank for b in quiet] == [0, 0, 4, 2, 0, 0, 0, 8]
    shown = [lights_out.figures(b, (1,) * b.size**2, "off") for b in quiet]
    assert [f.presses for f in shown] == [4, 5, 4, 15, 28, 33, 40, 25]
    assert [f.ways for f in shown] == [1, 1, 16, 4, 1, 1, 1, 256]
    four = lights_out.figures(quiet[2], (0,) * 16, "on")
    nine = shown[-1]
    assert four.share == 1 / 16 and nine.share == 1 / 256 and nine.quiet == 8


def test_all_on_is_reached_from_all_off_on_every_board():
    boards = [lights_out.Board(size=n) for n in range(3, 31)]
    boards += [lights_out.Board(shape="grid", size=n) for n in range(2, 10)]
    for b in boards:
        assert lights_out.solve(b, (0,) * lights_out.lamps(b), "on") is not None, b


def test_a_start_can_be_solved_exactly_when_it_is_perpendicular_to_every_quiet_pattern():
    boards = [lights_out.Board(size=n) for n in range(3, 13)] + [lights_out.Board(shape="grid", size=n) for n in (2, 3)]
    rng = random.Random(7)
    boards_and_starts = [(b, _all(lights_out.lamps(b))) for b in boards]
    for n in (4, 5):
        grid = lights_out.Board(shape="grid", size=n)
        boards_and_starts.append((grid, [tuple(rng.randrange(2) for _ in range(n * n)) for _ in range(300)]))
    for board, starts in boards_and_starts:
        quiet = lights_out.reduce(board).quiet
        for s in starts:
            keys = lights_out.solve(board, s, "off")
            perpendicular = all(sum(a & b for a, b in zip(s, q, strict=True)) % 2 == 0 for q in quiet)
            assert (keys is not None) == perpendicular
            if keys is not None:
                assert _pressed(board, s, keys) == (0,) * len(s)
                others = [tuple(k ^ v for k, v in zip(keys, combo, strict=True)) for combo in _spans(quiet, len(s))]
                assert sum(keys) == min(sum(o) for o in others), "the fewest of all ways"


def _spans(quiet: tuple[tuple[int, ...], ...], n: int) -> list[tuple[int, ...]]:
    out = [(0,) * n]
    for q in quiet:
        out += [tuple(a ^ b for a, b in zip(o, q, strict=True)) for o in out]
    return out


def test_the_dearest_board_is_nine_by_nine_81_rows_of_162_values_and_256_combinations():
    board = lights_out.Board(shape="grid", size=lights_out.GRID_MOST)
    red = lights_out.reduce(board)
    assert len(red.reduced) == len(red.record) == 81
    assert {len(a) + len(b) for a, b in zip(red.reduced, red.record, strict=True)} == {162}
    assert 2 ** len(red.quiet) == 256
    assert lights_out.RING_MOST == 30 and lights_out.GRID_FEWEST == 2 and lights_out.RING_FEWEST == 3


def test_the_generator_is_mulberry32_as_the_sorting_page_s():
    for seed in (0, 5, 1945, 2**32 - 1):
        assert [lights_out._draw(seed, i) for i in range(30)] == [sorting._draw(seed, i) for i in range(30)]
    starts = {lights_out.deal(GRID5, seed) for seed in range(400)}
    assert len(starts) == 400
    share = sum(lights_out.figures(GRID5, s, "off").solvable for s in starts) / 400
    assert 0.18 < share < 0.32, "about one in four"


def test_the_engine_refuses_what_the_page_never_asks():
    with pytest.raises(ValueError, match="a board is one of"):
        lights_out.Board(shape="torus")
    with pytest.raises(ValueError, match="a ring's lamps"):
        lights_out.Board(size=31)
    with pytest.raises(ValueError, match="a grid's side"):
        lights_out.Board(shape="grid", size=10)
    with pytest.raises(ValueError, match="a ring's lamps"):
        lights_out.Board(size=True)
    with pytest.raises(ValueError, match="a pattern is 7 values"):
        lights_out.figures(RING7, (0, 1, 2, 0, 0, 0, 0), "on")
    with pytest.raises(ValueError, match="a pattern is 7 values"):
        lights_out.press(RING7, (0,) * 6, 0)
    with pytest.raises(ValueError, match="a key is"):
        lights_out.press(RING7, (0,) * 7, 7)
    with pytest.raises(ValueError, match="a goal is one of"):
        lights_out.solve(RING7, (0,) * 7, "half")
    with pytest.raises(ValueError, match="a seed"):
        lights_out.deal(RING7, -1)
    with pytest.raises(ValueError, match="a lamp is"):
        lights_out.alone(RING7, 7)


def test_the_six_checks_hold():
    found = results("lights")
    assert [r.key for r in found] == ["quarter", "four_ways", "ring_seven", "ring_six", "nine", "fifteen"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["ring_six"]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("lights")}
    assert found["quarter"].expected == 0.25 and found["four_ways"].expected == 6
    rf, n1, n2 = _bits(_RF), _bits(_N1), _bits(_N2)
    four = (rf, [a ^ b for a, b in zip(rf, n1, strict=True)], [a ^ b for a, b in zip(rf, n2, strict=True)])
    four += ([a ^ b ^ c for a, b, c in zip(rf, n1, n2, strict=True)],)
    assert [sum(v) for v in four] == [6, 14, 12, 12]
    assert found["ring_seven"].expected == 128 and found["ring_six"].expected == 16
    assert found["nine"].expected == 256 and found["fifteen"].expected == 15
    assert found["four_ways"].setting["lamps"] == _F and found["quarter"].setting["lamps"] == _G
    assert found["ring_six"].setting == {"shape": "ring", "size": 6.0, "goal": "on", "seed": 5.0, "lamps": "100000"}
    assert "lamps" not in found["ring_seven"].setting
