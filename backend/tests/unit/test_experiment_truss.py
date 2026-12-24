"""The truss bridge's engine against the statics its page states.

Every figure in the page's sentences is asserted here: Warren's 13 joints and 23
rods, Pratt's and Howe's 12 and 21; the start's 150 kN pushed, 125 kN pulled, the
rod that buckles at 258 kN; the triangle's no way to move and the square's one; the
diagonals that change from push to pull as the load goes over; Pratt's and Howe's
diagonals under an even load; the 5 m upright that bears twice what the 7.07 m
diagonal does; the higher bridge's smaller forces and Eglisau's 90 m by 9 m; the
fold, which leaves every rod its length and only goes down, and starts exactly
where the missing rod carried something; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import truss_figures, truss_forces
from staunlabor.domain.experiments.truss_forces import Bridge

pytestmark = pytest.mark.unit

PAGE = Bridge()
BRIDGES = [Bridge(kind=k, panels=n, at_m=n * 2.5) for k in truss_forces.KINDS for n in (2, 4, 6, 8)]


def _along_kn(b: Bridge, rod: int) -> list[float]:
    """The force in one rod with the one load on each deck joint in turn."""
    return [truss_forces.rod_forces_kn(replace(b, at_m=i * b.panel_m))[rod - 1] for i in range(b.panels + 1)]


def _size(at: list[tuple[float, float]], rod: truss_forces.Rod) -> float:
    return math.dist(at[rod.a], at[rod.b])


@pytest.mark.parametrize("b", BRIDGES, ids=lambda b: f"{b.kind}-{b.panels}")
def test_every_bridge_has_just_the_rods_its_joints_need(b: Bridge):
    f = truss_figures(b)
    assert f.rods == len(truss_forces.rods(b)) == 2 * f.joints - 3
    assert truss_forces.ways_to_move(f.joints, f.rods) == 0
    assert truss_forces.ways_to_move(f.joints, f.rods - 1) == 1
    pairs = {frozenset((r.a, r.b)) for r in truss_forces.rods(b)}
    assert len(pairs) == f.rods, "no rod twice"


def test_the_pages_bridges_have_23_rods_and_21():
    warren, pratt = truss_figures(PAGE), truss_figures(Bridge(kind="pratt"))
    assert (warren.joints, warren.rods, warren.span_m) == (13, 23, 30.0)
    assert (pratt.joints, pratt.rods) == (12, 21)
    howe = truss_figures(Bridge(kind="howe"))
    assert (howe.joints, howe.rods) == (12, 21)


def test_a_triangle_cannot_change_its_shape_and_a_square_can_in_one_way():
    assert truss_forces.ways_to_move(3, 3) == 0
    assert truss_forces.ways_to_move(4, 4) == 1
    assert truss_forces.ways_to_move(4, 5) == 0


@pytest.mark.parametrize("b", BRIDGES, ids=lambda b: f"{b.kind}-{b.panels}")
@pytest.mark.parametrize("spread", ["one", "all"])
def test_at_every_joint_the_forces_add_up_to_naught(b: Bridge, spread: str):
    b = replace(b, spread=spread, at_m=1.3 * b.panel_m)
    f, at = truss_figures(b), truss_forces.joints(b)
    sums = [[0.0, -w] for w in truss_forces.joint_loads_kn(b)]
    sums[0][1] += f.left_kn
    sums[b.panels][1] += f.right_kn
    for rod, pull, length in zip(truss_forces.rods(b), f.forces_kn, f.lengths_m, strict=True):
        for here, there in ((rod.a, rod.b), (rod.b, rod.a)):
            for c in (0, 1):
                sums[here][c] += pull * (at[there][c] - at[here][c]) / length
    assert max(abs(s) for pair in sums for s in pair) < 1e-9
    assert f.left_kn + f.right_kn == pytest.approx(b.load_kn)


def test_at_the_start_the_top_is_pushed_with_150_kn_and_the_bottom_pulled_with_125():
    f = truss_figures(PAGE)
    assert f.state == "stands"
    assert f.left_kn == pytest.approx(50) and f.right_kn == pytest.approx(50)
    assert f.push_kn == pytest.approx(150) and f.push_rod == 9
    assert f.pull_kn == pytest.approx(125) and f.pull_rod == 3
    # The upper chord is pushed all along, the lower one pulled all along.
    for rod, force in zip(truss_forces.rods(PAGE), f.forces_kn, strict=True):
        assert rod.part not in ("upper", "lower") or (force > 0) == (rod.part == "lower")
    assert f"{f.lengths_m[11]:.2f}" == "5.59" and f"{f.forces_kn[11]:.1f}" == "-55.9"


def test_the_first_rod_buckles_at_258_kn_and_double_thickness_bears_sixteen_times_as_much():
    f = truss_figures(PAGE)
    assert f.weakest_rod == 9 and f"{f.breaks_kn:.0f}" == "258"
    assert f"{truss_forces.buckling_kn(5, 100):.0f}" == "388"
    assert truss_figures(replace(PAGE, load_kn=258.0)).state == "stands"
    assert truss_figures(replace(PAGE, load_kn=259.0)).state == "buckles"
    assert truss_forces.buckling_kn(5, 200) == pytest.approx(16 * truss_forces.buckling_kn(5, 100))


def test_the_diagonals_change_from_push_to_pull_as_the_load_goes_over():
    # Rod 16 runs from the deck's joint 2 up to the right: pulled while the load is left of it, pushed after.
    line = _along_kn(PAGE, 16)
    assert [f"{x:.1f}" for x in line] == ["0.0", "18.6", "37.3", "-55.9", "-37.3", "-18.6", "0.0"]
    # Every rod between the chords changes but the two at each end; the chords never do.
    changing = []
    for k, rod in enumerate(truss_forces.rods(PAGE), start=1):
        along = _along_kn(PAGE, k)
        if min(along) < 0 < max(along):
            changing.append(k)
            assert rod.part == "diagonal"
    assert changing == [14, 15, 16, 17, 18, 19, 20, 21]


def test_between_two_joints_the_force_goes_in_a_straight_line():
    for k in (3, 9, 16):
        line = _along_kn(PAGE, k)
        between = truss_forces.rod_forces_kn(replace(PAGE, at_m=11.5))[k - 1]
        assert between == pytest.approx(0.7 * line[2] + 0.3 * line[3])


def test_under_an_even_load_pratts_diagonals_are_pulled_and_howes_pushed():
    for kind, sign, longest in (("pratt", 1, 5.0), ("howe", -1, math.sqrt(50))):
        b = Bridge(kind=kind, spread="all")
        f = truss_figures(b)
        rows = list(zip(truss_forces.rods(b), f.forces_kn, f.lengths_m, strict=True))
        assert all(sign * x > 0 for r, x, _ in rows if r.part == "diagonal")
        inner = [m for r, x, m in rows if x < 0 and r.part in ("diagonal", "upright")]
        assert max(inner) == pytest.approx(longest)
        # The end posts are pushed in both, as long as Howe's diagonals: 58.9 kN, the first to buckle.
        ends = [(x, m) for r, x, m in rows if r.part == "end"]
        assert all(f"{x:.1f}" == "-58.9" and m == pytest.approx(math.sqrt(50)) for x, m in ends)
        assert rows[f.weakest_rod - 1][0].part == "end" and f"{f.breaks_kn:.0f}" == "329"
    upright, diagonal = truss_forces.buckling_kn(5, 100), truss_forces.buckling_kn(math.sqrt(50), 100)
    assert f"{math.sqrt(50):.2f}" == "7.07" and upright == pytest.approx(2 * diagonal)
    assert f"{upright:.0f}" == "388" and f"{diagonal:.0f}" == "194"


def test_a_bridge_twice_as_high_halves_the_chords_forces():
    low, high = truss_figures(replace(PAGE, height_m=2.5)), truss_figures(replace(PAGE, height_m=5.0))
    assert low.push_kn == pytest.approx(2 * high.push_kn) and low.pull_kn == pytest.approx(2 * high.pull_kn)
    # W·L/(4h), the middle chord: at Eglisau's 90 m by 9 m it would be 2.5 times the load.
    assert high.push_kn == pytest.approx(100 * 30 / (4 * 5))
    assert truss_forces.EGLISAU_SPAN_M == 90 and truss_forces.EGLISAU_HEIGHT_M == 9
    assert truss_forces.EGLISAU_SPAN_M / (4 * truss_forces.EGLISAU_HEIGHT_M) == 2.5


@pytest.mark.parametrize("kind", truss_forces.KINDS)
def test_the_fold_keeps_every_rods_length_and_lowers_the_load_step_by_step(kind: str):
    for k in range(1, truss_forces.rod_count(kind, 6) + 1, 2):
        b = Bridge(kind=kind, out=k)
        shapes = truss_forces.fold(b)
        if truss_figures(b).state == "loose":
            assert len(shapes) == 1
            continue
        assert len(shapes) > 5
        kept = [r for i, r in enumerate(truss_forces.rods(b), start=1) if i != k]
        for at in shapes:
            assert max(abs(_size(at, r) - _size(shapes[0], r)) for r in kept) < 1e-4
            assert at[0] == pytest.approx((0, 0)) and at[b.panels][1] == pytest.approx(0)
        loaded = [at[3][1] for at in shapes]
        # The last step may go past the lowest place, by less than a millimetre.
        assert all(q < p for p, q in itertools.pairwise(loaded[:-1])) and loaded[-1] < loaded[-2] + 1e-3


def test_a_pulled_rods_ends_move_apart_and_a_pushed_rods_together():
    for k, rod in enumerate(truss_forces.rods(PAGE), start=1):
        shapes = truss_forces.fold(replace(PAGE, out=k))
        grows = _size(shapes[1], rod) > _size(shapes[0], rod)
        assert grows == (truss_figures(PAGE).forces_kn[k - 1] > 0)


def test_without_a_rod_that_carries_nothing_the_bridge_stands_until_the_load_comes():
    b = Bridge(kind="pratt", out=12)
    f = truss_figures(b)
    assert f.forces_kn[11] == 0 and f.state == "loose" and len(truss_forces.fold(b)) == 1
    moved = replace(b, at_m=5.0)
    assert truss_figures(moved).state == "folds" and truss_figures(moved).forces_kn[11] == pytest.approx(100)
    assert len(truss_forces.fold(moved)) > 5
    # Under the even load only the middle upright of Pratt's carries nothing.
    even = truss_figures(Bridge(kind="pratt", spread="all")).forces_kn
    assert [k for k, x in enumerate(even, start=1) if x == 0] == [16]


def test_too_heavy_a_load_buckles_a_rod_also_where_an_idle_one_is_out():
    for spread, out, bears in (("one", 12, "258"), ("all", 16, "329")):
        b = Bridge(kind="pratt", spread=spread, load_kn=600.0, out=out)
        f = truss_figures(b)
        assert f.forces_kn[out - 1] == 0 and f.state == "buckles" and f.weakest_rod != out
        assert f"{f.breaks_kn:.0f}" == bears and len(truss_forces.fold(b)) == 1
        assert truss_figures(replace(b, load_kn=200.0)).state == "loose"
    # A missing rod that is needed folds the bridge, however heavy the load.
    assert truss_figures(Bridge(kind="pratt", load_kn=600.0, at_m=5.0, out=12)).state == "folds"


def test_a_load_over_a_support_asks_nothing_of_the_rods():
    for x in (0.0, 30.0):
        f = truss_figures(replace(PAGE, at_m=x))
        assert set(f.forces_kn) == {0.0} and f.breaks_kn is None
        assert (f.pull_rod, f.push_rod, f.weakest_rod, f.state) == (0, 0, 0, "stands")


@pytest.mark.parametrize(
    "change",
    [
        {"kind": "arch"},
        {"spread": "two"},
        {"panels": 5},
        {"panels": 10},
        {"panel_m": 0.5},
        {"height_m": math.nan},
        {"load_kn": 0},
        {"at_m": 31.0},
        {"rod_mm": 5},
        {"out": 24},
        {"out": -1},
    ],
)
def test_it_refuses_what_is_no_bridge_of_the_pages(change: dict[str, float | str]):
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_it_refuses_a_rod_of_no_length():
    with pytest.raises(ValueError, match="a length and a thickness"):
        truss_forces.buckling_kn(0, 100)


def test_the_six_checks_hold():
    got = {r.key: r for r in results("truss")}
    assert list(got) == ["count", "joint", "pratt", "howe", "chord", "euler"]
    assert all(r.deviation <= r.tolerance for r in got.values())
    said = {k: f"{r.measured:.1f}" for k, r in got.items()}
    assert said == {
        "count": "15.0",
        "joint": "-34.6",
        "pratt": "212.1",
        "howe": "-212.1",
        "chord": "150.0",
        "euler": "258.4",
    }
