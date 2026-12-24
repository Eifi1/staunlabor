"""The mobile's engine (``mobile_balance.py``) and every figure the page's prose states."""

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import mobile as checks
from staunlabor.domain.experiments import mobile_balance as engine

PAGE = engine.Mobile()
#: The page's trick: one gram more on leaf E.
ONE_MORE = replace(PAGE, leaves_g=(2.0, 4.0, 2.0, 3.0, 2.0))


def _tilts(m: engine.Mobile) -> list[float]:
    return [rod.tilt_deg for rod in engine.figures(m).rods]


def _levels(m: engine.Mobile) -> tuple[float, ...]:
    return tuple(rod.level_cm for rod in engine.figures(m).rods)


def _ends(m: engine.Mobile, k: int, angle: float, at: tuple[float, float]):
    """The rod's left end, right end and middle, hung from the point ``at``; heights count upwards."""
    length, thread = engine.LENGTHS_CM[k], m.threads_cm[k]
    c, s = math.cos(angle), math.sin(angle)
    return [
        (at[0] + x * c - m.bail_cm * s, at[1] - x * s - m.bail_cm * c)
        for x in (-thread, length - thread, length / 2 - thread)
    ]


def _energy(m: engine.Mobile, angles: list[float]) -> float:
    """Σ mass · height of every leaf and rod, the whole tree laid out from the ceiling down; the plumb
    threads' lengths only shift it, so they are left out."""
    a, b, c, d, e = m.leaves_g
    first = _ends(m, 0, angles[0], (0.0, 0.0))
    second = _ends(m, 1, angles[1], first[0])
    third = _ends(m, 2, angles[2], first[1])
    fourth = _ends(m, 3, angles[3], third[1])
    leaves = a * second[0][1] + b * second[1][1] + c * third[0][1] + d * fourth[0][1] + e * fourth[1][1]
    rods = zip(engine.LENGTHS_CM, (first, second, third, fourth), strict=True)
    return leaves + sum(m.rod_g_per_cm * length * ends[2][1] for length, ends in rods)


def test_the_pages_mobile_hangs_level_with_twelve_grams_on_the_ceilings_thread():
    f = engine.figures(PAGE)
    assert [rod.tilt_deg for rod in f.rods] == [0.0] * 4
    assert f.level == 4
    assert [rod.carried_g for rod in f.rods] == [12, 6, 6, 4]
    assert _levels(PAGE) == PAGE.threads_cm


def test_one_gram_more_on_leaf_e_tilts_the_three_rods_above_it_and_leaves_rod_2_alone():
    f = engine.figures(ONE_MORE)
    assert [round(rod.tilt_deg, 1) for rod in f.rods] == [14.4, 0.0, 10.8, 16.7]
    assert (f.level, f.steepest) == (1, 3)


def test_only_the_rods_above_a_leaf_answer_it():
    above = {0: {0, 1}, 1: {0, 1}, 2: {0, 2}, 3: {0, 2, 3}, 4: {0, 2, 3}}
    for leaf, rods in above.items():
        leaves = list(PAGE.leaves_g)
        leaves[leaf] += 1
        tilts = _tilts(replace(PAGE, leaves_g=tuple(leaves)))
        assert {k for k, tilt in enumerate(tilts) if tilt != 0} == rods


def test_a_gram_moved_from_d_to_e_tilts_only_their_own_rod():
    tilts = _tilts(replace(PAGE, leaves_g=(2.0, 4.0, 2.0, 2.0, 2.0)))
    assert [tilt != 0 for tilt in tilts] == [False, False, False, True]


def test_shifting_a_thread_tilts_its_own_rod_and_no_other():
    for k, length in enumerate(engine.LENGTHS_CM):
        threads = list(PAGE.threads_cm)
        threads[k] = length - 1
        tilts = _tilts(replace(PAGE, threads_cm=tuple(threads)))
        assert [tilt != 0 for tilt in tilts] == [j == k for j in range(4)]


def test_threads_at_their_level_places_level_any_mobile():
    for leaves, own in itertools.product([(1, 9, 9, 1, 9), (9, 1, 1, 9, 1), (5, 5, 5, 5, 5)], [0.0, 0.07, 0.2]):
        m = replace(PAGE, leaves_g=leaves, rod_g_per_cm=own)
        level = replace(m, threads_cm=_levels(m))
        assert engine.figures(level).level == 4
        assert max(map(abs, _tilts(level))) < 1e-9
        # Every such place is on the page's sliders, which stop 1 cm before the rods' ends.
        assert all(1 <= p <= length - 1 for p, length in zip(level.threads_cm, engine.LENGTHS_CM, strict=True))


def test_after_the_extra_gram_the_threads_go_towards_it():
    assert [round(p, 1) for p in _levels(ONE_MORE)] == [21.5, 12.0, 17.1, 4.8]


def test_the_rest_is_the_lowest_place_of_the_whole_tree_and_the_only_one():
    for m in (ONE_MORE, replace(ONE_MORE, rod_g_per_cm=0.1, bail_cm=3.0), engine.Mobile(threads_cm=(30, 3, 5, 9))):
        rest = [math.radians(tilt) for tilt in _tilts(m)]
        lowest = _energy(m, rest)
        for k, shift in itertools.product(range(4), (-1e-3, 1e-3, -0.5, 0.5, 2.0, math.pi)):
            moved = list(rest)
            moved[k] += shift
            assert _energy(m, moved) > lowest
        # No angle stands in another's term: moving two rods costs what each costs alone.
        both = [rest[0] + 0.3, rest[1], rest[2] - 0.4, rest[3]]
        alone = _energy(m, [rest[0] + 0.3, *rest[1:]]) + _energy(m, [*rest[:2], rest[2] - 0.4, rest[3]])
        assert _energy(m, both) - lowest == pytest.approx(alone - 2 * lowest, rel=1e-9)


def test_a_higher_bail_makes_the_mobile_less_sensitive():
    tilts = {h: _tilts(replace(ONE_MORE, bail_cm=h)) for h in (2.0, 6.0, 12.0)}
    assert round(tilts[2.0][0], 1) == 37.6
    assert round(tilts[6.0][0], 1) == 14.4
    assert round(tilts[12.0][0], 1) == 7.3


def test_the_rods_own_weight_draws_the_thread_towards_the_middle():
    assert _levels(PAGE)[1] == 12
    assert round(_levels(replace(PAGE, rod_g_per_cm=0.1))[1], 1) == 11.3


def test_each_puzzle_has_one_answer_in_whole_grams():
    answers = []
    for threads in engine.PUZZLES:
        fits = []
        for a, b, c, d, e in itertools.product(range(1, 10), repeat=5):
            # The lower rods first: most choices fail there, by hand and without the engine.
            if abs(a * threads[1] - b * (18 - threads[1])) > (a + b) * 0.1:
                continue
            if abs(d * threads[3] - e * (12 - threads[3])) > (d + e) * 0.1:
                continue
            m = engine.Mobile(leaves_g=(a, b, c, d, e), threads_cm=threads)
            if engine.figures(m).level == 4:
                fits.append((a, b, c, d, e))
        answers += fits
        assert len(fits) == 1
        assert max(map(abs, _tilts(engine.Mobile(leaves_g=fits[0], threads_cm=threads)))) < 1e-9
        # From the page's start for it, one gram everywhere, something is left to do.
        assert engine.figures(engine.Mobile(leaves_g=(1.0,) * 5, threads_cm=threads)).level < 4
    assert answers == [(4, 2, 3, 5, 1), (2, 7, 2, 1, 3), (6, 2, 4, 3, 5)]


def test_level_means_to_half_a_degree():
    assert engine.LEVEL_DEG == 0.5
    just = 12 + 6 * math.tan(math.radians(0.49))
    assert engine.figures(replace(PAGE, threads_cm=(20.0, just, 16.0, 3.0))).level == 4
    beyond = 12 + 6 * math.tan(math.radians(0.51))
    assert engine.figures(replace(PAGE, threads_cm=(20.0, beyond, 16.0, 3.0))).level == 3


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"leaves_g": (2.0,) * 4}, "five leaves"),
        ({"leaves_g": (0.0, 1.0, 1.0, 1.0, 1.0)}, "five leaves"),
        ({"leaves_g": (math.nan, 1.0, 1.0, 1.0, 1.0)}, "five leaves"),
        ({"threads_cm": (20.0, 12.0, 16.0)}, "four threads"),
        ({"threads_cm": (20.0, 19.0, 16.0, 3.0)}, "four threads"),
        ({"bail_cm": 0.0}, "bail stands"),
        ({"rod_g_per_cm": 0.3}, "centimetre of rod"),
    ],
)
def test_it_refuses_what_is_no_mobile_of_the_page(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_state_the_figures_their_titles_do():
    values = {case.key: case.expected() for case in checks.CASES}
    assert values["lever"] == 12
    assert values["bottom_up"] == 32
    assert round(values["gram"], 1) == 16.7
    assert round(values["bail"], 1) == 7.3
    assert round(values["heavy_rod"], 1) == 11.3
    assert round(values["lowest"], 1) == -41.6
