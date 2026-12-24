"""The strip with one side (``mobius``): what the page says of its sides, its edges and its pieces, held to the
engine; the pieces' links and the long band's twists counted from the crossings of the surface as it is drawn.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks.mobius import CASES
from staunlabor.domain.experiments import mobius_strip as e


def shown(twists: int, cut: str, way: float = 2.0) -> e.StripFigures:
    return e.figures(e.Strip(twists, cut, way))


def lines(twists: int, cut: str, apart: float) -> list[tuple[list[e.Point], list[e.Point]]]:
    """Every piece's middle line and one of its edges, once round itself."""
    out = []
    for p in e.pieces(twists, cut):
        lane = e.lane_cm(p.lane_cm, apart)
        round_ = p.rounds * (2 if p.edges == 1 else 1)
        out.append((e.curve(twists, lane, p.rounds, 90), e.curve(twists, lane + p.width_cm / 2, round_, 90)))
    return out


def test_an_ant_sees_both_sides_after_two_rounds_and_paints_them():
    one = shown(1, "none")
    assert (one.goal, one.closed, one.painted) == (2, True, 1.0)
    assert (one.pieces[0].sides, one.pieces[0].edges, one.pieces[0].edge_cm) == (1, 1, 80.0)
    # After one round she is where she began, on the back.
    assert e.home(1, 0.0, 1) == (0.0, -1) and not shown(1, "none", 1.0).closed
    assert e.at(1, 1.0, 1.5) == pytest.approx(e.at(1, 0.0, -1.5))
    assert shown(1, "none", 1.0).painted == 0.5


@pytest.mark.parametrize("twists", range(4))
def test_an_odd_number_has_one_side_and_one_edge_an_even_one_two(twists: int):
    f = shown(twists, "none")
    odd = twists % 2 == 1
    assert (f.pieces[0].sides, f.pieces[0].edges, f.goal) == ((1, 1, 2) if odd else (2, 2, 1))
    assert f.painted == (1.0 if odd else 0.5)
    assert f.pieces[0].edge_cm == (80.0 if odd else 40.0)


def test_down_the_middle_one_band_twice_as_long_and_half_as_wide():
    f = shown(1, "middle", 1.0)
    (band,) = f.pieces
    assert (f.goal, f.closed, f.links, f.knotted) == (1, True, 0, False)
    assert (band.length_cm, band.width_cm, band.sides, band.edges, band.twists) == (80.0, 2.5, 2, 2, 4)


def test_at_a_third_the_scissors_go_round_twice_and_leave_two_linked_pieces():
    assert not shown(1, "third", 1.0).closed
    f = shown(1, "third")
    long, short = f.pieces
    assert (f.goal, f.closed, f.links) == (2, True, 1)
    assert (long.length_cm, long.sides, long.twists) == (80.0, 2, 4)
    assert (short.length_cm, short.sides, short.twists) == (40.0, 1, 1)
    assert long.width_cm == pytest.approx(5 / 3) and short.width_cm == pytest.approx(5 / 3)


def test_even_strips_fall_into_two_rings_linked_once_for_two_half_twists():
    for cut in ("middle", "third"):
        loose, linked = shown(0, cut), shown(2, cut)
        assert (len(loose.pieces), loose.links, loose.goal) == (2, 0, 1)
        assert (len(linked.pieces), linked.links, linked.goal) == (2, 1, 1)
        assert all(p.length_cm == 40 and p.sides == 2 for p in loose.pieces + linked.pieces)
        assert [p.twists for p in linked.pieces] == [2, 2]
        # At a third one ring is twice as wide as the other, and the figures shown are the wider one's.
        for f in (loose, linked):
            assert f.pieces[0].width_cm == pytest.approx(f.pieces[1].width_cm * (2 if cut == "third" else 1))


def test_three_half_twists_leave_a_knot():
    f = shown(3, "middle", 1.0)
    assert (len(f.pieces), f.knotted, f.pieces[0].twists, f.pieces[0].length_cm) == (1, True, None, 80.0)
    third = shown(3, "third")
    assert (len(third.pieces), third.links, third.knotted, third.pieces[1].twists) == (2, 3, True, 3)
    assert not shown(3, "middle", 0.9).knotted and shown(3, "none").pieces[0].twists == 3


def test_the_knot_is_a_trefoil():
    """The long band's middle line goes round the ring twice while it winds three times round the
    ring's own middle line, on a torus: the (2, 3) torus knot."""
    lane = e.lane_cm(-e.WIDTH_CM / 4, 1.0)
    assert abs(lane) < e.RADIUS_CM
    line = e.curve(3, lane, 2, 90)
    angles = [math.atan2(z, math.hypot(x, y) - e.RADIUS_CM) for x, y, z in line]
    turned = sum(math.remainder(b - a, 2 * math.pi) for a, b in zip(angles, angles[1:] + angles[:1], strict=True))
    assert turned / (2 * math.pi) == pytest.approx(3)


@pytest.mark.parametrize("apart", [0.0, 0.5, 1.0])
def test_links_and_twists_are_those_of_the_surface_however_far_it_is_pulled(apart: float):
    for twists in range(4):
        for cut in ("middle", "third"):
            f = shown(twists, cut)
            wound = lines(twists, cut, apart)
            if len(wound) == 2:
                assert abs(e.linking(wound[0][0], wound[1][0])) == f.links
            for p, (middle, edge) in zip(f.pieces, wound, strict=True):
                around = abs(e.linking(middle, edge))
                if p.edges == 1:
                    assert around == p.twists
                elif p.twists is not None:
                    assert 2 * around == p.twists
                else:
                    assert around == 6, "the knotted band's edge winds six times, knot and twist together"


def half_twists_seen(line: list[e.Point], edge: list[e.Point]) -> float:
    """The twist along a closed band as it lies: how far its edge turns about its middle line, in half-twists."""

    def unit(a: list[float]) -> list[float]:
        return [x / math.hypot(*a) for x in a]

    def dot(a: list[float], b: list[float]) -> float:
        return sum(x * y for x, y in zip(a, b, strict=True))

    ahead, across = [], []
    for k, (p, q) in enumerate(zip(line, edge, strict=True)):
        t = unit([b - a for a, b in zip(line[k - 1], line[(k + 1) % len(line)], strict=True)])
        out = [b - a for a, b in zip(p, q, strict=True)]
        ahead.append(t)
        across.append(unit([x - dot(out, t) * y for x, y in zip(out, t, strict=True)]))
    turned = 0.0
    for k, (t, u) in enumerate(zip(ahead, across, strict=True)):
        w = across[(k + 1) % len(across)]
        cross = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
        turned += dot(t, cross)
    return abs(turned) / math.pi


@pytest.mark.parametrize("cut", ["middle", "third"])
@pytest.mark.parametrize("apart", [0.0, 0.5, 1.0])
def test_about_two_of_the_long_bands_four_half_twists_are_seen_in_the_drawing(cut: str, apart: float):
    """The other two are in its going round twice: its edge winds twice round its middle line all the same."""
    band = e.pieces(1, cut)[0]
    lane = e.lane_cm(band.lane_cm, apart)
    line, edge = (e.curve(1, v, band.rounds, 720) for v in (lane, lane + band.width_cm / 2))
    assert half_twists_seen(line, edge) == pytest.approx(2, abs=0.35)
    assert band.twists == 4


def test_the_pieces_keep_all_the_paper_and_stay_clear_of_each_other():
    for twists in range(4):
        for cut in e.CUTS:
            found = e.pieces(twists, cut)
            assert sum(p.length_cm * p.width_cm for p in found) == pytest.approx(e.LENGTH_CM * e.WIDTH_CM)
            for p in found:
                far = abs(e.lane_cm(p.lane_cm, 1.0)) + p.width_cm / 2
                assert far <= 4.8 + 1e-9 < e.RADIUS_CM, "no piece reaches the ring's axis"


def test_the_paper_and_the_bound():
    assert e.LENGTH_CM == 40 and e.WIDTH_CM == 5
    assert f"{e.SHORTEST_CM:.2f}" == "8.66" and f"{math.sqrt(3):.2f}" == "1.73"
    assert f"{e.RADIUS_CM:.2f}" == "6.37" and e.SHORTEST_CM < e.LENGTH_CM
    # The drawing stretches what paper cannot: the edge drawn is longer than the 80 cm of the paper's.
    edge = e.curve(1, e.WIDTH_CM / 2, 2, 720)
    assert sum(math.dist(a, b) for a, b in zip(edge, edge[1:] + edge[:1], strict=True)) > 80.5


def test_the_engine_refuses_what_is_no_strip():
    for wrong in (
        {"twists": 4},
        {"twists": -1},
        {"twists": 1.5},
        {"cut": "across"},
        {"way": 2.1},
        {"way": math.nan},
        {"apart": -0.1},
        {"apart": math.inf},
    ):
        with pytest.raises(ValueError):
            e.Strip(**wrong)  # type: ignore[arg-type]


def test_the_checks_hold():
    assert [c.key for c in CASES] == ["middle", "third", "rings", "edge", "surface", "shortest"]
    values = [c.expected() for c in CASES]
    for case, expected in zip(CASES, values, strict=True):
        assert case.measured() == pytest.approx(expected, abs=1e-9)
    assert [f"{v:.2f}" for v in values] == ["4.00", "80.00", "2.00", "80.00", "7.62", "8.66"]
