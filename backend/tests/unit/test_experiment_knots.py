"""What holds a knot (``knot_friction.py``): every figure the page's prose states, what tightness, friction and the hand do
to the knot, and that the model behaves where its answer is known without it.

What was measured on real cords (Crowell's nylon) stands here as its source prints it; the model does not produce it.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import knots as checks
from staunlabor.domain.experiments import knot_friction as engine

REEF = engine.figures(engine.Setup())
GRANNY = engine.figures(engine.Setup("granny"))
#: B. Crowell, "The physics of knots", lightandmatter.com, his table: nylon's friction coefficient.
NYLON, NYLON_ERROR = 0.22, 0.05
#: The same table's Dyneema, printed with a question mark (".05-.08?"); in his trials neither knot held in it.
DYNEEMA = (0.05, 0.08)


def of(knot: str, tight: float = 0.0, friction: float = 0.22, **more: float) -> engine.KnotFigures:
    return engine.figures(engine.Setup(knot, tight, friction, **more))


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_at_nylons_friction_the_reef_knot_holds_and_the_granny_knot_slips() -> None:
    assert engine.Setup().friction == NYLON
    assert REEF.locks and REEF.holds and REEF.needed_n == 0
    assert not GRANNY.holds
    assert round(GRANNY.needed_n, 1) == 6.2


def test_the_thresholds_are_those_the_page_names() -> None:
    assert [round(k.threshold, 2) for k in (REEF, GRANNY)] == [0.21, 0.26]
    assert [round(of(k, 1.0).threshold, 2) for k in engine.KNOTS] == [0.20, 0.24]
    # Within the error of the measured coefficient both knots may hold or slip.
    assert NYLON - NYLON_ERROR < REEF.threshold < GRANNY.threshold < NYLON + NYLON_ERROR


def test_in_dyneema_neither_knot_holds_however_tight() -> None:
    assert not any(of(knot, 1.0, friction).holds for knot in engine.KNOTS for friction in DYNEEMA)


def test_the_rope_is_bent_by_1_3_turns_in_the_reef_knot_and_by_0_8_in_the_granny_knot() -> None:
    turns = [round(k.wrap_rad / (2 * math.pi), 2) for k in (REEF, GRANNY)]
    assert turns == [1.3, 0.8]
    assert [round(of(k, 1.0).wrap_rad / (2 * math.pi), 2) for k in engine.KNOTS] == [1.5, 1.0]


def test_wrapping_alone_would_leave_17_of_100_newtons_and_never_none() -> None:
    assert round(100 * math.exp(-0.22 * REEF.wrap_rad)) == 17
    assert math.exp(-0.5 * of("reef", 1.0).wrap_rad) > 0
    # The squeeze takes the rest.
    assert engine.share(0.22, REEF.wrap_rad) == 0


def test_how_hard_one_pulls_does_not_decide_whether_it_holds() -> None:
    for pull in (10.0, 500.0):
        assert of("reef", pull_n=pull).locks
        assert of("granny", pull_n=pull).needed_n / pull == pytest.approx(GRANNY.share)


def test_a_hand_holds_what_the_knot_lets_through() -> None:
    assert of("granny", held_n=7.0).holds and not of("granny", held_n=7.0).locks
    assert not of("granny", held_n=6.0).holds


def test_without_friction_the_whole_pull_arrives() -> None:
    for knot in engine.KNOTS:
        assert of(knot, friction=0.0).needed_n == 100.0


@pytest.mark.parametrize("knot", engine.KNOTS)
def test_more_friction_and_a_tighter_knot_always_let_less_through(knot: str) -> None:
    shares = [of(knot, friction=k / 100).share for k in range(51)]
    assert all(b < a or a == b == 0 for a, b in itertools.pairwise(shares))
    assert of(knot, 1.0, 0.1).share < of(knot, 0.5, 0.1).share < of(knot, 0.0, 0.1).share


@pytest.mark.parametrize("knot", engine.KNOTS)
@pytest.mark.parametrize("tight", [0.0, 0.4, 1.0])
def test_the_knot_holds_itself_from_its_threshold_on(knot: str, tight: float) -> None:
    mu = of(knot, tight).threshold
    assert 2 * mu * math.exp(mu * of(knot, tight).wrap_rad / 2) == pytest.approx(1)
    assert of(knot, tight, mu + 1e-6).locks and not of(knot, tight, mu - 1e-6).locks


def test_three_crossings_work_against_three_in_the_reef_knot_and_all_six_alike_in_the_granny_knot() -> None:
    reef, granny = (engine.crossings(knot) for knot in engine.KNOTS)
    assert sorted(c.twist for c in reef) == [-1, -1, -1, 1, 1, 1]
    assert {c.twist for c in granny} == {1}
    assert (engine.fluctuation("reef"), engine.fluctuation("granny")) == (1, 0)
    # Only the upper half is turned over, and there every crossing.
    assert [a.left_over != b.left_over for a, b in zip(reef, granny, strict=True)] == [c.upper for c in reef]


def test_in_the_reef_knot_each_loop_lies_wholly_over_or_wholly_under_the_neck_of_the_other() -> None:
    def over(knot: str, column: int) -> set[bool]:
        return {c.left_over for c in engine.crossings(knot) if c.column == column}

    assert [len(over("reef", column)) for column in (-1, 1)] == [1, 1]
    assert [len(over("granny", column)) for column in (-1, 1)] == [2, 2]


def test_nine_of_27_colourings_are_allowed_on_the_trefoil_and_only_the_three_plain_ones_on_the_ring() -> None:
    everything = list(itertools.product(range(engine.COLOURS), repeat=3))
    assert len(everything) == 27
    assert engine.colourings("trefoil") == 9
    allowed = [c for c in everything if all(engine.kept("ring", c))]
    assert allowed == [(0, 0, 0), (1, 1, 1), (2, 2, 2)]
    assert engine.colourings("ring") == 3


def test_the_rule_is_all_alike_or_all_different() -> None:
    for diagram in engine.DIAGRAMS:
        for colours in itertools.product(range(engine.COLOURS), repeat=3):
            met = [len({colours[k] for k in at}) for at in engine.pieces(diagram)]
            assert engine.kept(diagram, colours) == [n in (1, 3) for n in met]


@pytest.mark.parametrize(
    ("change", "told"),
    [
        ({"knot": "bow"}, "reef knot or a granny knot"),
        ({"diagram": "eight"}, "trefoil or a ring"),
        ({"tight": 1.1}, "from 0 to 1"),
        ({"friction": 0.6}, "0 to 0.5"),
        ({"pull_n": 5.0}, "10 to 500 N"),
        ({"held_n": 101.0}, "no harder than the rope is pulled"),
        ({"pull_n": 10.0, "held_n": 20.0}, "no harder than the rope is pulled"),
        ({"friction": math.nan}, "0 to 0.5"),
    ],
)
def test_it_refuses_what_it_does_not_model(change: dict[str, float | str], told: str) -> None:
    with pytest.raises(ValueError, match=told):
        engine.figures(engine.Setup(**change))
