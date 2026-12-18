"""Kites and darts: the engine's cuts against the geometry and the counts its
page states.

Every figure in the page's catalogue sentences is asserted here: the kite's
angles 72°, 72°, 72° and 144°, the dart's 36°, 72°, 36° and 216°, their long
sides φ = 1.618 times the short ones and the kite's area φ times the dart's;
the cut tile for tile as Wikipedia's figures of the sun and the star draw it
(their first three cuts); the half tiles 10, 20, 50, 130, 340, 890 from the sun,
Fibonacci's numbers; the page's start, the sun cut three times, 65 kites and
40 darts; after five cuts 445 kites and 275 darts, 1.6182 a dart, 0.009 %
above φ, from the star 275 and 170, 1.6176; after seven 3050 and 1885,
1.618037; the gap to φ shrinking 6.85 times a cut; a tile 1/29 of its first
size after seven cuts; the kites' share of the floor 72.4 %; the seven
vertex figures, each one's kites and darts, 681 vertices inside after five
cuts of the sun; the middle a star after one cut, a sun after two; every
dart's notch filled by two kites.

The second computations are written here: the angles from the corners'
co-ordinates, the areas as sums of triangles against the decagon's and the
star's, Fibonacci's numbers added up, and the vertices' corners against the
seven figures' sums of 360°.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import penrose as p


def _fibonacci(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


def _angle_deg(at: tuple[float, float], one: tuple[float, float], other: tuple[float, float]) -> float:
    """The angle at ``at`` between the lines to ``one`` and ``other``, 0° to 360°
    turning from ``one`` anticlockwise."""
    a = math.atan2(one[1] - at[1], one[0] - at[0])
    b = math.atan2(other[1] - at[1], other[0] - at[0])
    return math.degrees(b - a) % 360


def _whole(name: str) -> list[tuple[float, float]]:
    """The first whole tile of the start, its corners in order round it: a
    kite's head, side, tail, other side; a dart's tip, wing, notch, other wing."""
    one, two = p.start(name)[:2]
    if name == "sun":
        return [p.xy(one.a), p.xy(one.c), p.xy(one.b), p.xy(two.c)]
    return [p.xy(one.b), p.xy(one.c), p.xy(one.a), p.xy(two.c)]


def _inner_angles(corners: list[tuple[float, float]]) -> list[float]:
    angles = []
    for i, at in enumerate(corners):
        before, after = corners[i - 1], corners[(i + 1) % len(corners)]
        angles.append(round(_angle_deg(at, after, before), 9))
    # Taken the other way round if the corners run clockwise.
    return angles if sum(angles) == pytest.approx(360) else [round(360 - a, 9) for a in angles]


def test_the_kite_and_the_dart_have_the_angles_and_sides_of_the_page():
    phi = p.PHI
    assert phi == pytest.approx(1.618034, abs=5e-7) and phi**2 == pytest.approx(phi + 1, rel=1e-15)
    assert _inner_angles(_whole("sun")) == pytest.approx([72, 72, 144, 72], abs=1e-9)
    assert _inner_angles(_whole("star")) == pytest.approx([72, 36, 216, 36], abs=1e-9)
    for name in p.STARTS:
        corners = _whole(name)
        sides = sorted(math.dist(corners[i], corners[i - 1]) for i in range(4))
        assert sides[2] == pytest.approx(sides[3], rel=1e-12) and sides[0] == pytest.approx(sides[1], rel=1e-12)
        assert sides[3] == pytest.approx(1.0, rel=1e-12) and sides[3] / sides[0] == pytest.approx(p.PHI, rel=1e-12)


def test_the_kite_s_area_is_phi_times_the_dart_s():
    assert p.tile_area(p.KITE) == pytest.approx(math.sin(math.radians(36)), rel=1e-12)
    assert p.tile_area(p.DART) == pytest.approx(math.sin(math.radians(108)) / p.PHI**2, rel=1e-12)
    assert p.tile_area(p.KITE) / p.tile_area(p.DART) == pytest.approx(p.PHI, rel=1e-12)
    assert f"{p.tile_area(p.KITE):.4f}" == "0.5878" and f"{p.tile_area(p.DART):.4f}" == "0.3633"


def test_the_points_are_exact_sums_of_the_tenth_roots_of_unity():
    zeta = p._power(1)
    assert p._power(10) == p._ONE and p._power(5) == (-1, 0, 0, 0)
    assert p.xy(zeta) == pytest.approx((math.cos(math.pi / 5), math.sin(math.pi / 5)), abs=1e-15)
    assert p.xy(p._power(3)) == pytest.approx((math.cos(3 * math.pi / 5), math.sin(3 * math.pi / 5)), abs=1e-15)
    golden = (1, 0, 1, -1)
    assert p.xy(golden) == pytest.approx((p.PHI, 0.0), abs=1e-15)
    assert p._times(golden, p._INV_PHI) == p._ONE and p._times(p._INV_PHI, p._INV_PHI) == p._INV_PHI_2
    closed = (p.COS_36, p.COS_72, p.SIN_36, p.SIN_72)
    turns = (math.pi / 5, 2 * math.pi / 5)
    assert closed == pytest.approx([*(math.cos(t) for t in turns), *(math.sin(t) for t in turns)], abs=1e-16)


def test_the_cuts_draw_wikipedia_s_figures_of_the_sun_and_the_star_tile_for_tile():
    # Counted from the figures' SVG files ("Penrose sun 1.svg" … "Penrose star 3.svg"):
    # whole kites, whole darts, half kites and half darts at the rim. The
    # corners themselves were compared by hand, triangle for triangle.
    figures = {
        ("sun", 1): (10, 5, 0, 0),
        ("sun", 2): (25, 10, 0, 10),
        ("sun", 3): (60, 35, 10, 10),
        ("star", 1): (5, 5, 0, 0),
        ("star", 2): (15, 5, 0, 10),
        ("star", 3): (35, 20, 10, 10),
    }
    for (name, steps), counted in figures.items():
        t = p.tally(name, steps)
        assert (t.whole_kites, t.whole_darts, t.rim_kites, t.rim_darts) == counted, (name, steps)


def test_every_cut_keeps_the_outline_and_makes_each_tile_1_over_phi_as_large():
    decagon = 5 * math.sin(math.radians(36))
    for name, area in (("sun", decagon), ("star", 5 * p.tile_area(p.DART))):
        for steps in range(p.MOST_STEPS + 1):
            halves = p.patch(name, steps)
            assert sum(p.half_area(h) for h in halves) == pytest.approx(area, rel=1e-12)
            for h in halves[:: max(1, len(halves) // 50)]:
                first = p.tile_area(h.kind) / 2
                assert p.half_area(h) == pytest.approx(first / p.PHI ** (2 * steps), rel=1e-9)
    assert f"{p.PHI**p.MOST_STEPS:.2f}" == "29.03" and p.figures("sun", 7).long_side == pytest.approx(1 / 29.03, 1e-3)


def test_the_half_tiles_are_the_substitution_matrix_s_power_fibonacci_s_numbers():
    for n in range(21):
        assert p.substitution(n) == (
            (_fibonacci(2 * n + 1), _fibonacci(2 * n)),
            (_fibonacci(2 * n), _fibonacci(2 * n - 1) if n else 1),
        )
    for steps in range(p.MOST_STEPS + 1):
        (kk, kd), (dk, dd) = p.substitution(steps)
        sun, star = p.tally("sun", steps), p.tally("star", steps)
        assert (sun.half_kites, sun.half_darts) == (10 * kk, 10 * dk)
        assert (star.half_kites, star.half_darts) == (10 * kd, 10 * dd)
    assert [p.tally("sun", n).half_kites for n in range(6)] == [10, 20, 50, 130, 340, 890]
    # About φ² = 2.618 times as many half kites and half darts a cut; 9870 half tiles after seven.
    assert len(p.patch("sun", p.MOST_STEPS)) == 9870 and f"{p.PHI**2:.3f}" == "2.618"
    for name in p.STARTS:
        last, before = p.tally(name, p.MOST_STEPS), p.tally(name, p.MOST_STEPS - 1)
        assert last.half_kites / before.half_kites == pytest.approx(p.PHI**2, rel=1e-4)
        assert last.half_darts / before.half_darts == pytest.approx(p.PHI**2, rel=1e-4)


def test_after_five_cuts_of_the_sun_1_6182_kites_a_dart():
    start = p.figures(p.START, p.START_STEPS)
    assert (p.START, p.START_STEPS) == ("sun", 3) and (start.kites, start.darts) == (65, 40)
    assert start.kites_per_dart == 1.625
    five = p.figures("sun", 5)
    assert (five.half_kites, five.half_darts, five.kites, five.darts) == (890, 550, 445, 275)
    assert f"{five.kites_per_dart:.4f}" == "1.6182" and f"{100 * five.off_golden / p.PHI:.3f}" == "0.009"
    assert (five.whole_kites, five.whole_darts, five.rim_kites, five.rim_darts) == (440, 265, 10, 20)
    star = p.figures("star", 5)
    assert (star.kites, star.darts) == (275, 170) and f"{star.kites_per_dart:.4f}" == "1.6176"
    seven = p.figures("sun", 7)
    assert (seven.kites, seven.darts) == (3050, 1885) and f"{seven.kites_per_dart:.6f}" == "1.618037"
    assert f"{seven.off_golden:.1e}" == "3.1e-06"


def test_the_kites_per_dart_close_in_on_phi_from_above_and_below_6_85_times_a_cut():
    sun = [p.figures("sun", n).kites_per_dart for n in range(1, p.MOST_STEPS + 1)]
    star = [p.figures("star", n).kites_per_dart for n in range(1, p.MOST_STEPS + 1)]
    assert sun == [_fibonacci(2 * n + 1) / _fibonacci(2 * n) for n in range(1, p.MOST_STEPS + 1)]
    assert all(r > p.PHI for r in sun) and all(r < p.PHI for r in star)
    assert sun == sorted(sun, reverse=True) and star == sorted(star)
    assert p.figures("sun", 0).kites_per_dart is None and p.figures("star", 0).kites_per_dart == 0.0
    shrinks = [(sun[i] - p.PHI) / (sun[i + 1] - p.PHI) for i in range(4, len(sun) - 1)]
    # F₂ₙ₊₁/F₂ₙ − φ = ψ²ⁿ/F₂ₙ (Binet, ψ = −1/φ): a cut takes ψ² off the top and
    # puts φ² on the bottom.
    assert shrinks == pytest.approx([p.PHI**4] * len(shrinks), rel=1e-3) and f"{p.PHI**4:.2f}" == "6.85"


def test_the_kites_cover_72_4_per_cent_of_the_floor_in_the_end():
    limit = p.PHI**2 / (p.PHI**2 + 1)
    assert f"{100 * limit:.1f}" == "72.4"
    assert p.figures("sun", 7).kite_area_share == pytest.approx(limit, abs=1e-5)
    assert p.figures("star", 7).kite_area_share == pytest.approx(limit, abs=1e-5)
    assert p.figures("sun", 0).kite_area_share == 1.0 and p.figures("star", 0).kite_area_share == 0.0


def test_every_inner_vertex_is_one_of_the_seven_figures():
    named = {f: (k, d) for f, k, d in zip(p.FIGURES, p.FIGURE_KITES, p.FIGURE_DARTS, strict=True)}
    assert named == {
        "sun": (5, 0),
        "star": (0, 5),
        "ace": (2, 1),
        "deuce": (2, 2),
        "jack": (3, 2),
        "queen": (4, 1),
        "king": (2, 3),
    }
    angles = dict(zip(p.CORNERS, p.CORNER_ANGLES, strict=True))
    whole = {c: 2 * a if h == 2 else a for c, a, h in zip(p.CORNERS, p.CORNER_ANGLES, p.CORNER_HALVES, strict=True)}
    assert whole == {"head": 2, "tail": 4, "side": 2, "notch": 6, "tip": 2, "wing": 1} and len(angles) == 6
    found = {}
    for name in p.STARTS:
        for steps in range(p.MOST_STEPS + 1):
            for v in p.vertices(name, steps):
                assert sum(n * whole[c] for n, c in zip(v.corners, p.CORNERS, strict=True)) == 10
                found.setdefault(v.figure, set()).add(v.corners)
    # Each figure meets one way only: Wikipedia's figure of the seven, its
    # kites and darts as the engine names them.
    assert {f: len(c) for f, c in found.items()} == dict.fromkeys(p.FIGURES, 1)
    corners = {f: dict(zip(p.CORNERS, next(iter(c)), strict=True)) for f, c in found.items()}
    assert corners["sun"]["head"] == 5 and corners["star"]["tip"] == 5
    assert (corners["ace"]["notch"], corners["ace"]["side"]) == (1, 2)
    assert (corners["deuce"]["tail"], corners["deuce"]["wing"]) == (2, 2)
    assert (corners["jack"]["head"], corners["jack"]["tail"], corners["jack"]["wing"]) == (2, 1, 2)
    assert (corners["queen"]["side"], corners["queen"]["tip"]) == (4, 1)
    assert (corners["king"]["side"], corners["king"]["tip"]) == (2, 3)


def test_after_five_cuts_of_the_sun_681_vertices_inside_and_all_seven_figures():
    five = p.figures("sun", 5)
    assert five.inner_vertices == 681 and sum(five.figure_counts) == 681
    assert dict(zip(p.FIGURES, five.figure_counts, strict=True)) == {
        "sun": 40,
        "star": 16,
        "ace": 265,
        "deuce": 165,
        "jack": 100,
        "queen": 60,
        "king": 35,
    }
    assert [p.corner_patterns("sun", n) for n in range(p.MOST_STEPS + 1)] == [1, 3, 5, 7, 7, 7, 7, 7]
    assert [p.corner_patterns("star", n) for n in range(p.MOST_STEPS + 1)] == [1, 2, 4, 6, 7, 7, 7, 7]


def test_the_middle_is_a_star_after_one_cut_and_a_sun_after_two():
    def middle(name: str, steps: int) -> str:
        (found,) = [v.figure for v in p.vertices(name, steps) if math.hypot(v.x, v.y) < 1e-12]
        return found

    assert [middle("sun", n) for n in range(5)] == ["sun", "star", "sun", "star", "sun"]
    assert [middle("star", n) for n in range(5)] == ["star", "sun", "star", "sun", "star"]


def test_every_dart_s_notch_holds_two_kites():
    for name in p.STARTS:
        for steps in range(1, p.MOST_STEPS + 1):
            notches, filled = p.notches_filled(name, steps)
            assert notches == filled > 0
            assert notches == p.figure_counts(name, steps)[p.FIGURES.index("ace")]
    assert p.notches_filled("sun", 5) == (265, 265)


def test_the_engine_refuses_what_the_page_never_asks():
    with pytest.raises(ValueError, match="starts as one of"):
        p.patch("rhomb", 1)
    with pytest.raises(ValueError, match="0 to 7 times"):
        p.patch("sun", 8)
    with pytest.raises(ValueError, match="0 to 7 times"):
        p.vertices("star", -1)
    with pytest.raises(ValueError, match="0 to 7 times"):
        p.patch("sun", True)
    with pytest.raises(ValueError, match="naught or more"):
        p.substitution(-1)
    with pytest.raises(ValueError, match="a kite or a dart"):
        p.tile_area("rhomb")
    with pytest.raises(ValueError, match="no Penrose vertex"):
        p._figure(1, 3)


def test_the_six_checks_hold():
    found = results("penrose")
    assert [r.key for r in found] == ["sun_five", "star_five", "golden", "area", "seven", "ace"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("penrose")}
    assert f"{found['sun_five'].expected:.7f}" == "1.6181818" and found["sun_five"].expected == 89 / 55
    assert f"{found['star_five'].expected:.7f}" == "1.6176471" and found["star_five"].expected == 55 / 34
    assert f"{found['golden'].expected:.7f}" == "1.6180340" and f"{found['golden'].measured:.7f}" == "1.6180371"
    assert f"{found['golden'].deviation:.1e}" == "1.9e-06"
    assert (_fibonacci(15) - p.PHI * _fibonacci(14)) == pytest.approx((-1 / p.PHI) ** 14, rel=1e-9)
    assert f"{(1 / p.PHI) ** 14 / _fibonacci(14):.1e}" == "3.1e-06" and f"{1 / 3770 / p.PHI:.0e}" == "2e-04"
    assert f"{found['area'].measured:.7f}" == "1.6180340" and found["area"].deviation < 1e-14
    assert (found["seven"].expected, found["seven"].measured) == (7.0, 7.0)
    assert (found["ace"].expected, found["ace"].measured) == (1.0, 1.0)
    assert f"{1 / 550:.0e}" == "2e-03" and f"{1 / 265:.0e}" == "4e-03"
    for r in found.values():
        assert r.setting["start"] in p.STARTS and 0 <= r.setting["steps"] <= p.MOST_STEPS
