"""The body with one rest: its engine against the geometry its page states.

A flat plate cannot do with fewer than two lows without a weight; the solid's one low
and one high, found again by looking at every direction; its centre of mass and its
convexity by other means than the engine's; the rolling, which runs downhill and ends
at the low; and every figure the page's texts name (CLAUDE.md: "the prose states only
what a test asserts").
"""

from __future__ import annotations

import math
import random

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import gomboc

BODY = gomboc.Shape()
SLICE = gomboc.Shape(figure="slice")


def _slice(oval: float, egg: float, weight: float = 0.0) -> gomboc.Shape:
    return gomboc.Shape(figure="slice", oval=oval, egg=egg, weight=weight)


def _r(eps: float, turn: float, theta: float, phi: float) -> float:
    """Sloan's equation 16, the winding ``turn`` times his."""
    c = math.cos(theta)
    return (1 + 4 * eps * math.sin(theta) * math.cos(phi - turn * 1.5 * math.pi * (c - c**3 / 3))) ** 0.25


def _heading(slant: float, way: float) -> tuple[float, float]:
    """``θ, φ`` a little ``way`` from the low, ``slant`` off the meridian, on the great circle."""
    x, y, z = -math.cos(way), -math.sin(slant) * math.sin(way), -math.cos(slant) * math.sin(way)
    return math.acos(z), math.atan2(y, x)


def _least_bulge(shape: gomboc.Shape, n: int = 24) -> float:
    """The least of ``q'' + q``, ``q = 1/r``, over directions and headings: a body is convex where it is not negative."""
    eps, h, least = gomboc.push(shape), 2e-3, math.inf

    def q(v: gomboc.Vec) -> float:
        size = math.sqrt(sum(a * a for a in v))
        return 1 / _r(eps, shape.turn, math.acos(max(-1.0, min(1.0, v[2] / size))), math.atan2(v[1], v[0]))

    for i in range(1, n):
        theta = math.pi * i / n
        for j in range(2 * n):
            phi = math.pi * j / n
            u = (math.sin(theta) * math.cos(phi), math.sin(theta) * math.sin(phi), math.cos(theta))
            south = (math.cos(theta) * math.cos(phi), math.cos(theta) * math.sin(phi), -math.sin(theta))
            east = (-math.sin(phi), math.cos(phi), 0.0)
            for k in range(8):
                a = math.pi * k / 8
                way = tuple(math.cos(a) * s + math.sin(a) * e for s, e in zip(south, east, strict=True))
                ahead, back = (
                    q(tuple(math.cos(d) * x + math.sin(d) * w for x, w in zip(u, way, strict=True)))  # type: ignore[arg-type]
                    for d in (h, -h)
                )
                least = min(least, (ahead - 2 * q(u) + back) / (h * h) + q(u))
    return least


def test_a_flat_plate_without_a_weight_always_has_two_lows_or_more():
    ovals, eggs = (0.0, 0.01, 0.05, 0.1), (0.0, 0.01, 0.03, 0.04)
    for oval in ovals:
        for egg in eggs:
            f = gomboc.figures(_slice(oval, egg))
            if oval == egg == 0:
                assert f.anywhere and f.lows == 0
            else:
                assert f.lows == f.highs >= 2 and f.saddles == 0 and f.off_mm == 0
    # The egg alone is a rounded triangle: three.
    assert gomboc.figures(_slice(0.0, 0.04)).lows == 3


def test_the_plates_middle_is_its_centre_of_mass():
    """``∫R³·e^{iφ}dφ`` by a plain sum."""
    n = 3600
    for oval, egg in ((0.1, 0.03), (0.1, 0.04)):
        shape = _slice(oval, egg)
        turns = [2 * math.pi * i / n for i in range(n)]
        for wave in (math.cos, math.sin):
            assert abs(sum(gomboc.rim(shape, a)[0] ** 3 * wave(a) for a in turns) / n) < 1e-12


def test_the_pages_plate_lies_on_two_sides_until_the_weight_is_a_third():
    f = gomboc.figures(SLICE)
    assert (f.lows, f.highs) == (2, 2)
    assert f"{f.lowest_mm:.1f} {f.highest_mm:.1f} {f.drop_mm:.1f}" == "43.8 55.8 12.0"
    shares = [w / 100 for w in range(61)]
    first = next(w for w in shares if gomboc.figures(_slice(0.1, 0.03, w)).lows == 1)
    assert first == 0.33
    assert all(gomboc.figures(_slice(0.1, 0.03, w)).lows == 1 for w in shares if w >= first)


def test_every_plate_bulges_everywhere():
    for oval in (0.0, 0.05, gomboc.OVAL_MOST):
        for egg in (0.0, 0.03, gomboc.EGG_MOST):
            for i in range(360):
                r, r1, r2 = gomboc.rim(_slice(oval, egg), math.radians(i))
                assert r * r + 2 * r1 * r1 - r * r2 > 0


def test_the_body_has_one_low_and_one_high_and_nothing_else():
    f = gomboc.figures(BODY)
    assert (f.lows, f.highs, f.saddles, f.anywhere) == (1, 1, 0, False)
    assert f"{f.lowest_mm:.1f} {f.highest_mm:.1f} {f.drop_mm:.1f}" == "48.3 51.6 3.3"
    assert abs(f.off_mm) < 1e-12
    assert f"{f.push:.4f} {f.push_most:.4f}" == "0.0331 0.0368"
    assert f"{f.push * gomboc.RADIUS_MM:.2f} {f.push_most * gomboc.RADIUS_MM:.2f}" == "1.65 1.84"
    assert (f.push / f.push_most, gomboc.RADIUS_MM) == (pytest.approx(0.9), 50.0)
    low, high = (next(r for r in gomboc.rests(BODY) if r.kind == kind) for kind in ("low", "high"))
    assert (low.angle, low.z, high.angle, high.z) == (pytest.approx(math.pi), 0.0, pytest.approx(0.0), 0.0)
    # The low lies 3.5 % under the ball, the high 3.2 % over it.
    assert f"{100 - 2 * f.lowest_mm:.1f} {2 * f.highest_mm - 100:.1f}" == "3.5 3.2"


def test_the_rests_are_those_found_by_looking_everywhere():
    """Every direction of a grid against its eight neighbours, at a turn where there are six rests and at one with two."""
    n = 90
    for turn, wanted in ((0.7, (2, 2)), (1.0, (1, 1)), (1.4, (1, 1))):
        shape = gomboc.Shape(turn=turn)
        off = gomboc.centre_off(shape)
        rows = [
            [gomboc.distance_mm(shape, gomboc.place(2 * math.pi * j / n, -1 + (2 * i + 1) / n), off) for j in range(n)]
            for i in range(n)
        ]
        lows = highs = 0
        for i in range(1, n - 1):
            for j in range(n):
                near = [rows[i + a][(j + b) % n] for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]
                lows += rows[i][j] < min(near)
                highs += rows[i][j] > max(near)
        f = gomboc.figures(shape)
        assert (f.lows, f.highs) == wanted
        assert lows >= f.lows and highs >= f.highs
        flat = [x for row in rows for x in row]
        assert min(flat) == pytest.approx(f.lowest_mm, abs=0.02) and max(flat) == pytest.approx(f.highest_mm, abs=0.02)


def test_poincare_and_hopf_count_the_saddles():
    for i in range(50, 151, 5):
        for depth in (0.2, 0.9):
            f = gomboc.figures(gomboc.Shape(turn=i / 100, depth=depth))
            assert f.lows + f.highs - f.saddles == 2
            assert f.lows == (2 if i <= 95 else 1)


def test_the_one_low_comes_just_before_the_whole_turn():
    lows = {i: gomboc.figures(gomboc.Shape(turn=i / 100)).lows for i in range(90, 101)}
    assert [lows[i] for i in (90, 95, 96, 100)] == [2, 2, 1, 1]
    # At nine tenths of a turn a fifth of a millimetre off the middle is enough for a second low.
    nine = gomboc.figures(gomboc.Shape(turn=0.9))
    assert (nine.lows, nine.highs, nine.saddles) == (2, 2, 2) and f"{nine.off_mm:.2f}" == "0.21"
    half = gomboc.figures(gomboc.Shape(turn=0.5))
    assert (half.lows, half.highs, half.saddles) == (2, 2, 2) and f"{half.off_mm:.1f}" == "2.7"


def test_the_pushes_close_a_circle_at_a_whole_turn():
    """``∫(1 − z²)·e^{iP}dz`` by a plain sum: 4/3 of ``sin(πτ)/(πτ)``, naught at ``τ = 1``."""
    n = 4000
    for turn, share in ((0.5, 2 / math.pi), (1.0, 0.0)):
        total = 0.0
        for i in range(n):
            z = -1 + (2 * i + 1) / n
            total += (1 - z * z) * math.cos(1.5 * math.pi * turn * (z - z**3 / 3)) * 2 / n
        assert total * 3 / 4 == pytest.approx(share, abs=1e-6)
    assert f"{2 / math.pi:.2f}" == "0.64"


def test_the_body_bulges_everywhere_and_sloans_push_does_not():
    for turn in (0.5, 0.75, 1.0, 1.25, 1.5):
        assert _least_bulge(gomboc.Shape(turn=turn)) > 0
    # At a push of 0.17, which the note calls enough, the low is hollow: r² + 2r'² − r·r'' < 0 already from 0.0368 on.
    k = 1.5 * math.pi
    for eps, hollow in ((0.0367, False), (0.0368, True), (0.17, True)):
        assert (eps * (1 + k * k) > 1 - 4 * eps) is hollow


def test_slantwise_the_dent_begins_at_97_per_cent_of_the_bound():
    """At the low ``f = sin θ·cos(φ − P)`` bends by ``[[1 + k², k], [k, 1]]``; its larger root counts, not ``1 + k²``."""
    shares = {}
    for turn in (0.5, 1.0, 1.5):
        k = turn * 1.5 * math.pi
        root = (2 + k * k + math.sqrt((2 + k * k) ** 2 - 4)) / 2
        shares[turn] = (5 + k * k) / (4 + root)
        # On Sloan's surface, by differences, the steepest slant: straight there, hollow beyond, bulging before.
        most, slant = gomboc.push_most(gomboc.Shape(turn=turn)), math.atan2(k, root - 1)
        for factor, sign in ((0.99, 1), (1.01, -1)):
            eps, h = factor * shares[turn] * most, 1e-3
            q = [1 / _r(eps, turn, *_heading(slant, d)) for d in (h, 0.0, -h)]
            assert sign * ((q[0] - 2 * q[1] + q[2]) / (h * h) + q[1]) > 0
    assert f"{100 * shares[1.0]:.0f}" == "97"
    # The slider's most stays under it at every turn: the least share is that of the least turn.
    assert gomboc.DEPTH_MOST < shares[0.5] < shares[1.0] < shares[1.5]


def test_it_rolls_downhill_and_to_the_low():
    figures = gomboc.figures(BODY)
    off, drop = gomboc.centre_off(BODY), figures.drop_mm / gomboc.RADIUS_MM
    rng = random.Random(17)
    for _ in range(3):
        u = gomboc.place(rng.uniform(0, 2 * math.pi), rng.uniform(-1, 1))
        last = gomboc.height_mm(BODY, u, off)
        for _ in range(12):
            for _ in range(300):
                u = gomboc.step(BODY, u, off, drop)
            here = gomboc.height_mm(BODY, u, off)
            assert here < last
            last = here
        assert last < figures.lowest_mm + 0.35
    assert (gomboc.FASTEST, gomboc.EASY, round(1 / gomboc.STEP_S)) == (0.8, 0.06, 1200)
    # From beside the head: at the low itself after ten seconds.
    u = gomboc.rolled(BODY, gomboc.place(0.03, 0.02), 10)
    assert gomboc.height_mm(BODY, u, off) == pytest.approx(figures.lowest_mm, abs=0.01)
    # The skin is almost flat along the meridian there, so the last of the way is a creep.
    assert u[0] < -0.98


def test_a_weighted_disc_turns_as_its_moment_says():
    """``dψ/dt = −v·sin ψ/√(sin²ψ + (2q)²)``: the time from one angle to another by a plain sum."""
    disc = _slice(0.0, 0.0, 0.3)
    start, seconds = math.radians(170), 1.5
    end = math.atan2(*reversed(gomboc.rolled(disc, gomboc.place(start, 0.0), seconds)[:2]))
    n = 20_000
    width = (start - end) / n
    total = sum(
        math.sqrt(math.sin(a) ** 2 + (2 * gomboc.EASY) ** 2) / (gomboc.FASTEST * math.sin(a)) * width
        for a in (end + (i + 0.5) * width for i in range(n))
    )
    assert total == pytest.approx(seconds, rel=1e-6)


def test_the_height_over_the_table_is_the_distance_at_a_rest_and_less_elsewhere():
    for shape in (BODY, SLICE, gomboc.Shape(turn=0.7), _slice(0.1, 0.03, 0.2)):
        off = gomboc.centre_off(shape)
        for r in gomboc.rests(shape):
            u = gomboc.place(r.angle, r.z)
            assert gomboc.height_mm(shape, u, off) == pytest.approx(r.height_mm, rel=1e-9)
            assert gomboc.distance_mm(shape, u, off) == pytest.approx(r.height_mm, rel=1e-9)
        u = gomboc.place(1.0, 0.0)
        assert gomboc.height_mm(shape, u, off) < gomboc.distance_mm(shape, u, off)


def test_the_first_bodys_push_as_the_paper_gives_it():
    """5·10⁻⁵ of the radius: on a ball a metre across a fortieth of a millimetre."""
    assert gomboc.FIRST_PUSH == 5e-5
    assert pytest.approx(0.025) == gomboc.FIRST_PUSH * 500


def test_a_disc_without_a_weight_stays_where_it_lies():
    disc = _slice(0.0, 0.0)
    u = gomboc.place(1.0, 0.0)
    assert gomboc.rests(disc) == [] and gomboc.step(disc, u, 0.0, 0.0) == u


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="a slice or a body"):
        gomboc.Shape(figure="cube")
    for change in ({"oval": 0.2}, {"egg": -0.01}, {"weight": 0.7}, {"turn": 0.4}, {"depth": 1.0}, {"turn": math.nan}):
        with pytest.raises(ValueError, match=r"is from .* to"):
            gomboc.Shape(**change)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="an angle and a z"):
        gomboc.place(0.0, 1.1)
    with pytest.raises(ValueError, match="up to 120 s"):
        gomboc.rolled(BODY, gomboc.place(0.0, 0.0), -1)


def test_the_six_checks_hold():
    found = results("gomboc")
    assert [r.key for r in found] == ["plane", "toy", "two", "low", "half_turn", "hollow"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, True, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("gomboc")}
    assert found["plane"].expected == 4 and found["two"].expected == 2 and found["toy"].expected == 35
    assert f"{found['low'].expected:.2f}" == "48.26"
    assert f"{found['half_turn'].expected:.2f}" == "2.73"
    assert f"{found['hollow'].expected:.4f}" == "0.0368"
