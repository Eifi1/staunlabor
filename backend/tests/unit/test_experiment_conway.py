"""The Game of Life: the engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: the rule
B3/S23 and the torus as one whole number agreeing with it; the field of 112 × 56
and the R-pentomino's ash of 109 × 51 in it; the R-pentomino's 1103 generations
to settle at 116 cells, six gliders flying off, the most cells 319 in generation
821, judged in generation 1223, and 1710 on the torus; pi's 173 at 55 cells,
five blinkers, six blocks and two ponds; Gardner's T, rows of seven and of
ten; the heptomino's pulsar after 32,
period 3, 48, 56 and 72 cells; diehard gone in generation 130; the glider a
cell on in four, c/4; the gun's first glider apart in generation 15, five cells
more every 30, 236 cells after 1200, and wrecked on the torus, 62 cells from
generation 605; the soup from 1970 with 1928 cells, 2133 after one generation,
a cycle of period 2 from generation 4253 at 180 cells, 2.87 %; twenty soups
between 1.82 % and 3.79 %, 2.96 % on average, spread 17 %; 5 % and 90 % at the
start; the torus's 2^6272 states, 1889 digits; the judging rule's edges; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
import random
import statistics

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import conway_figures
from staunlabor.domain.experiments import game_of_life as life

pytestmark = pytest.mark.unit

PLANE = life.World()
TORUS = life.World(torus=True)


def _fate(pattern: str, torus: bool = False, seed: int = life.SOUP_SEED, density: float = 0.3) -> life.Verdict:
    setup = life.Setup(pattern=pattern, torus=torus, seed=seed, density=density)
    seen = life.fate(life.start(setup), life.World(torus=torus))
    assert seen is not None, pattern
    return seen


def _groups(cells: frozenset[life.Cell]) -> list[set[life.Cell]]:
    """The cells in groups whose members touch, a cell's eight neighbours."""
    left, out = set(cells), []
    while left:
        first = left.pop()
        group, todo = {first}, [first]
        while todo:
            x, y = todo.pop()
            for dx, dy in ((a, b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
                if (x + dx, y + dy) in left:
                    left.remove((x + dx, y + dy))
                    group.add((x + dx, y + dy))
                    todo.append((x + dx, y + dy))
        out.append(group)
    return out


def _is_glider(group: set[life.Cell]) -> bool:
    """Five cells that are the same five, a cell on diagonally, four generations later."""
    if len(group) != 5:
        return False
    later = life.run(frozenset(group), PLANE, 4).cells
    if len(later) != 5:
        return False
    shifts = {(a[0] - b[0], a[1] - b[1]) for a, b in zip(sorted(later), sorted(group), strict=True)}
    return len(shifts) == 1 and all(abs(v) == 1 for v in shifts.pop())


def test_the_rule_is_b3_s23_counted_over_the_eight_neighbours():
    assert life.BIRTH == (3,) and life.SURVIVE == (2, 3)
    # A cell alone and any pair die at once, a block stands, a blinker turns, three in an L are born a fourth.
    assert life.step(frozenset({(0, 0)}), PLANE) == frozenset()
    for dx, dy in ((1, 0), (0, 1), (1, 1), (1, -1), (2, 0), (2, 1), (2, 2), (5, 3)):
        assert life.step(frozenset({(0, 0), (dx, dy)}), PLANE) == frozenset()
    block = frozenset({(0, 0), (1, 0), (0, 1), (1, 1)})
    assert life.step(block, PLANE) == block
    assert life.step(frozenset({(0, 1), (1, 1), (2, 1)}), PLANE) == frozenset({(1, 0), (1, 1), (1, 2)})
    assert life.step(frozenset({(0, 0), (1, 0), (0, 1)}), PLANE) == block
    # All at once: a row of five loses its ends and grows above and below, Gardner's two colours.
    row = frozenset((x, 0) for x in range(5))
    assert life.step(row, PLANE) == frozenset((x, y) for x in (1, 2, 3) for y in (-1, 0, 1))


def test_the_torus_as_one_number_steps_as_the_rule_round_its_edges():
    """The fast torus against :func:`step` with its edges joined, on soups of many sizes."""
    draws = random.Random(1970)
    for _ in range(25):
        w, h = draws.randint(8, 24), draws.randint(8, 24)
        world = life.World(torus=True, width=w, height=h)
        cells = life.soup(draws.randrange(2**32), draws.uniform(0.1, 0.6), w, h)
        by_rule = cells
        for _ in range(30):
            by_rule = life.step(by_rule, world)
        assert life.run(cells, world, 30).cells == by_rule
    # A glider crossing the corner comes back whole on the other side.
    corner = frozenset(((x + 6) % 8, (y + 6) % 8) for x, y in life.shape("glider"))
    world = life.World(torus=True, width=8, height=8)
    assert life.run(corner, world, 32).cells == corner


def test_the_field_holds_the_r_pentomino_s_ash_and_its_six_gliders_fly_off():
    assert (life.FIELD_W, life.FIELD_H) == (112, 56)
    settled = life.run(life.start(life.Setup()), PLANE, 1103)
    inside = frozenset(c for c in settled.cells if 0 <= c[0] < 112 and 0 <= c[1] < 56)
    xs, ys = [x for x, _ in inside], [y for _, y in inside]
    assert (max(xs) - min(xs) + 1, max(ys) - min(ys) + 1) == (109, 51)
    assert len(settled.cells) == 116 and len(inside) == 86
    flying = _groups(settled.cells - inside)
    assert len(flying) == 6 and all(_is_glider(g) for g in flying)


def test_the_r_pentomino_settles_after_1103_generations_at_116_cells():
    seen = _fate("rpentomino")
    assert (seen.kind, seen.start, seen.period, seen.seen) == ("settles", 1103, 1, 1223)
    shown = conway_figures(life.Setup(), 1223)
    assert (shown.cells, shown.peak, shown.peak_at, shown.density) == (116, 319, 821, None)
    assert shown.verdict == seen
    # The generation before it still changed, and nothing was judged before 1223.
    run = life.run(life.start(life.Setup()), PLANE, 1103).counts
    assert run[1102] != 116 and len(life.shape("rpentomino")) == 5
    assert life.figures(life.Setup(), 1222).verdict is None
    # On the torus its gliders come back into the ash.
    torus = _fate("rpentomino", torus=True)
    assert (torus.kind, torus.start, torus.period) == ("oscillates", 1710, 2)


def test_pi_settles_after_173_to_five_blinkers_six_blocks_and_two_ponds():
    seen = _fate("pi")
    assert (seen.kind, seen.start, seen.period) == ("oscillates", 173, 2)
    settled = life.run(life.start(life.Setup(pattern="pi")), PLANE, 173).cells
    sizes = sorted(len(g) for g in _groups(settled))
    assert sizes == [3] * 5 + [4] * 6 + [8] * 2 and len(settled) == 55 == 5 * 3 + 6 * 4 + 2 * 8


def test_the_heptomino_becomes_the_pulsar_after_32_of_period_3():
    seen = _fate("pulsar")
    assert (seen.kind, seen.start, seen.period, seen.dx, seen.dy) == ("oscillates", 32, 3, 0, 0)
    counts = life.run(life.start(life.Setup(pattern="pulsar")), PLANE, 35).counts
    assert counts[32:36] == (48, 56, 72, 48) and len(life.shape("pulsar")) == 7


def test_gardner_s_t_and_rows_end_as_his_column_says():
    """The T-tetromino's traffic lights after nine moves, the row of seven's honey farm
    after 14, the row of ten's pentadecathlon of period 15."""
    t = life.fate(frozenset({(0, 0), (1, 0), (2, 0), (1, 1)}), PLANE)
    assert t is not None and (t.kind, t.start, t.period) == ("oscillates", 9, 2)
    lights = life.run(frozenset({(0, 0), (1, 0), (2, 0), (1, 1)}), PLANE, 9).cells
    assert sorted(len(g) for g in _groups(lights)) == [3, 3, 3, 3]
    seven = life.fate(frozenset((x, 0) for x in range(7)), PLANE)
    assert seven is not None and (seven.kind, seven.start) == ("still", 14)
    farm = life.run(frozenset((x, 0) for x in range(7)), PLANE, 14).cells
    assert sorted(len(g) for g in _groups(farm)) == [6, 6, 6, 6]
    ten = life.fate(frozenset((x, 0) for x in range(10)), PLANE)
    assert ten is not None and (ten.kind, ten.period) == ("oscillates", 15)


def test_diehard_is_gone_in_generation_130():
    seen = _fate("diehard")
    assert (seen.kind, seen.start) == ("dies", 130)
    assert life.run(life.start(life.Setup(pattern="diehard")), PLANE, 129).counts[-1] > 0


def test_the_glider_is_itself_again_a_cell_on_after_four_generations():
    seen = _fate("glider")
    assert (seen.kind, seen.start, seen.period, seen.dx, seen.dy) == ("moves", 0, 4, 1, 1)
    assert max(abs(seen.dx), abs(seen.dy)) / seen.period == 0.25
    # Down and to the right, as Gardner says; on the torus no shift is looked for, its count holds.
    glider = life.shape("glider")
    assert life.run(glider, PLANE, 4).cells == frozenset((x + 1, y + 1) for x, y in glider)
    assert (_fate("glider", torus=True).kind, _fate("glider", torus=True).start) == ("settles", 0)


def test_the_gun_lets_its_first_glider_go_in_generation_15_and_one_every_30():
    seen = _fate("gun")
    assert (seen.kind, seen.period, seen.more, seen.seen) == ("grows", 30, 5, 120)
    gun = life.start(life.Setup(pattern="gun"))
    assert len(gun) == 36
    run = life.run(gun, PLANE, 1200)
    assert run.counts[1200] == 236
    assert all(run.counts[t + 30] - run.counts[t] == 5 for t in range(1170))
    assert seen.more / seen.period == 1 / 6
    apart = [t for t in range(1, 31) if any(_is_glider(g) for g in _groups(life.run(gun, PLANE, t).cells))]
    assert apart[0] == 15
    # On the torus the stream comes round and wrecks it.
    on_torus = life.Setup(pattern="gun", torus=True)
    growing = life.figures(on_torus, 120).verdict
    assert growing is not None and growing.kind == "grows"
    assert life.figures(on_torus, 440).verdict is None
    wrecked = life.figures(on_torus, 725)
    assert wrecked.verdict is not None and (wrecked.verdict.kind, wrecked.verdict.start) == ("settles", 605)
    assert wrecked.cells == 62


def test_the_page_s_soup_settles_at_2_87_percent_and_twenty_soups_about_2_96():
    setup = life.Setup(pattern="soup", torus=True)
    assert (life.SOUP_SEED, life.SOUP_DENSITY) == (1970, 0.3)
    assert len(life.start(setup)) == 1928
    seen = _fate("soup", torus=True)
    assert (seen.kind, seen.start, seen.period) == ("oscillates", 4253, 2)
    shown = life.figures(setup, seen.seen)
    assert (shown.cells, shown.peak, shown.peak_at) == (180, 2133, 1)
    assert shown.density == 180 / 6272 and f"{100 * shown.density:.2f}" == "2.87"
    densities = []
    for seed in range(20):
        found = _fate("soup", torus=True, seed=seed)
        assert (found.kind, found.period) == ("oscillates", 2) and found.seen <= life.MOST_GENERATIONS
        densities.append(life.figures(life.Setup(pattern="soup", torus=True, seed=seed), found.seen).density)
    mean = statistics.mean(densities)
    assert f"{100 * min(densities):.2f}" == "1.82" and f"{100 * max(densities):.2f}" == "3.79"
    assert f"{100 * mean:.2f}" == "2.96" and round(statistics.pstdev(densities) / mean, 2) == 0.17
    # Cornu & Hilhorst's 0.02872, from tori of 128 cells and more, lies 3.1 % under their mean.
    assert f"{100 * (1 - life.SETTLED_DENSITY / mean):.1f}" == "3.1"


def test_a_thin_soup_leaves_little_and_a_crowded_one_dies_at_once():
    thin = _fate("soup", torus=True, density=0.05)
    shown = life.figures(life.Setup(pattern="soup", torus=True, density=0.05), thin.seen)
    assert shown.density is not None and f"{100 * shown.density:.2f}" == "0.29"
    crowded = _fate("soup", torus=True, density=0.9)
    assert (crowded.kind, crowded.start) == ("dies", 2)


def test_the_torus_has_two_to_the_6272_states_a_number_of_1889_digits():
    assert life.FIELD_W * life.FIELD_H == 6272
    assert len(str(2**6272)) == 1889 == math.floor(6272 * math.log10(2)) + 1


def test_the_judging_rule_waits_for_its_hold_and_its_longest_period():
    assert (life.LONGEST_PERIOD, life.HOLD) == (30, 120)
    # The empty field has died at once; a block stands still from the start.
    assert life.fate(frozenset(), PLANE) == life.Verdict("dies", 0, 0, 0)
    block = frozenset({(0, 0), (1, 0), (0, 1), (1, 1)})
    assert life.fate(block, PLANE) == life.Verdict("still", 0, 1, 1)
    # Two gliders flying apart repeat nowhere, but their count holds: settled once held for 120.
    pair = life.shape("glider") | frozenset((-x - 10, -y - 10) for x, y in life.shape("glider"))
    assert life.fate(pair, PLANE) == life.Verdict("settles", 0, 1, 120)
    assert life.fate(pair, PLANE, horizon=119) is None
    # The empty pattern's figures: nothing, from the start.
    figures = life.figures(life.Setup(pattern="empty"), 3)
    assert figures.verdict == life.Verdict("dies", 0, 0, 0) and figures.peak == 0


def test_the_engine_refuses_what_the_page_never_asks():
    with pytest.raises(ValueError, match="a pattern is one of"):
        life.Setup(pattern="acorn")
    with pytest.raises(ValueError, match="a seed"):
        life.Setup(seed=-1)
    with pytest.raises(ValueError, match="from naught to one"):
        life.Setup(density=1.5)
    with pytest.raises(ValueError, match="width is a whole number from 8 to 256"):
        life.World(torus=True, width=4)
    with pytest.raises(ValueError, match="within its width and height"):
        life.step(frozenset({(112, 0)}), TORUS)
    with pytest.raises(ValueError, match="pair of whole numbers"):
        life.step(frozenset({(0.5, 0)}), PLANE)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="within 4096 cells"):
        life.run(frozenset({(5000, 0)}), PLANE, 1)
    with pytest.raises(ValueError, match="at most 5000 live cells"):
        life.run(frozenset((x, y) for x in range(100) for y in range(51)), PLANE, 1)
    # A row of 4000 is allowed and grows to 11,994 in one generation, past which the plane stops.
    row = frozenset((x, 0) for x in range(4000))
    assert life.run(row, PLANE, 1).counts == (4000, 11_994)
    with pytest.raises(ValueError, match="at most 5000 live cells"):
        life.run(row, PLANE, 2)
    with pytest.raises(ValueError, match="the generations is a whole number from 0 to 10000"):
        life.run(frozenset(), PLANE, 10_001)
    with pytest.raises(ValueError, match="a shape is one of"):
        life.shape("soup")
    with pytest.raises(ValueError, match="the horizon"):
        life.fate(frozenset(), PLANE, -1)
    with pytest.raises(ValueError, match="the generation"):
        life.figures(life.Setup(), 10_001)


def test_the_trick_s_two_curves_settle_and_grow():
    """The trick's chart, 1200 generations of each on the open plane."""
    pentomino = life.run(life.start(life.Setup()), PLANE, 1200).counts
    gun = life.run(life.start(life.Setup(pattern="gun")), PLANE, 1200).counts
    assert pentomino[1103:] == (116,) * 98 and max(pentomino) == 319
    assert gun[1200] == 236 and gun[0] == 36


@pytest.fixture(scope="module")
def found():
    return {r.key: r for r in results("conway")}


def test_the_six_checks_hold(found):
    assert set(found) == {"glider", "rpentomino", "pi", "pulsar", "gun", "soup"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state(found):
    assert found["glider"].expected == 0.25 == found["glider"].measured
    assert found["rpentomino"].expected == 1103 and found["pi"].expected == 173
    assert found["pulsar"].expected == 32 and found["gun"].expected == 30
    soup = found["soup"]
    assert soup.expected == 0.02872 and f"{soup.measured:.6f}" == "0.028699" and soup.tolerance == 0.5
    assert f"{100 * soup.deviation:.2f}" == "0.07"
    assert soup.setting["world"] == "torus" and soup.setting["seed"] == 1970.0 and soup.setting["density"] == 0.3
    assert {r.setting["pattern"] for r in found.values()} == {"glider", "rpentomino", "pi", "pulsar", "gun", "soup"}
