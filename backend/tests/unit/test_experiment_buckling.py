"""The buckling ruler: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import buckling as b

pytestmark = pytest.mark.unit

RULER = b.Ruler()


def _rk4_elastica(lam: float, curvature: float, length: float, steps: int = 4000) -> list[float]:
    """θ'' = −λ²·sin θ from a clamp (θ = 0) with the given curvature, stepped
    by classical Runge–Kutta along the arc: θ, θ', and the sideways and
    upward reach at the end. A second way to the engine's elliptic integrals
    that shares nothing with them."""
    h = length / steps

    def f(s: list[float]) -> list[float]:
        return [s[1], -lam * lam * math.sin(s[0]), math.sin(s[0]), math.cos(s[0])]

    def ahead(s: list[float], d: list[float], by: float) -> list[float]:
        return [a + by * x for a, x in zip(s, d, strict=True)]

    s = [0.0, curvature, 0.0, 0.0]
    for _ in range(steps):
        k1 = f(s)
        k2 = f(ahead(s, k1, h / 2))
        k3 = f(ahead(s, k2, h / 2))
        k4 = f(ahead(s, k3, h))
        s = [a + h / 6 * (p + 2 * q + 2 * r + w) for a, p, q, r, w in zip(s, k1, k2, k3, k4, strict=True)]
    return s


def test_the_exhibit_s_ruler_and_its_three_critical_loads_the_page_states():
    # Steel of 200 GPa, 30 cm, 25 mm wide, 0.8 mm thick: I = b·h³/12.
    assert (RULER.youngs_gpa, RULER.length_m, RULER.width_m, RULER.thickness_m) == (200.0, 0.30, 0.025, 0.0008)
    assert b.second_moment_m4(RULER) == pytest.approx(0.025 * 0.0008**3 / 12, rel=1e-15)
    assert b.stiffness_n_m2(RULER) == pytest.approx(0.21333, rel=1e-4)
    f = b.figures(RULER)
    # Clamped below and free above: 596 g, 5.85 N.
    assert round(f.critical_kg[0] * 1000) == 596
    assert round(f.critical_n[0], 2) == 5.85
    # Hinged at both ends 2.39 kg, four times; clamped at both 9.54 kg, sixteen times.
    assert round(f.critical_kg[1], 2) == 2.39
    assert round(f.critical_kg[2], 2) == 9.54
    assert f.critical_n[1] / f.critical_n[0] == pytest.approx(4, rel=1e-14)
    assert f.critical_n[2] / f.critical_n[0] == pytest.approx(16, rel=1e-14)
    assert b.critical_kg(RULER, "clamped_free") == pytest.approx(f.critical_kg[0], rel=1e-15)


def test_twice_as_thick_carries_eight_times_and_twice_as_long_a_quarter():
    base = b.critical_n(RULER, "clamped_free")
    thick = b.Ruler(thickness_m=2 * RULER.thickness_m)
    long = b.Ruler(length_m=2 * RULER.length_m)
    wide = b.Ruler(width_m=2 * RULER.width_m)
    assert b.critical_n(thick, "clamped_free") / base == pytest.approx(8, rel=1e-14)
    assert b.critical_n(long, "clamped_free") / base == pytest.approx(0.25, rel=1e-14)
    assert b.critical_n(wide, "clamped_free") / base == pytest.approx(2, rel=1e-14)


@pytest.mark.parametrize(("ends", "factor"), [("clamped_free", 2.0), ("pinned_pinned", 1.0), ("clamped_clamped", 0.5)])
def test_the_grid_is_the_discrete_closed_form_for_every_end_and_every_count(ends: str, factor: float):
    """P_N = 4EI/h²·sin²(πh/(2KL)), h = L/N: for pinned ends the discrete
    second derivative's eigenvalue; the clamped ends' grids are the pinned
    one's of the half and the quarter wave, by symmetry."""
    for n in range(b.FEWEST_PIECES, 11):
        mu = b.grid_eigenvalues(ends, n, 1)[0]
        assert mu == pytest.approx(4 * n * n * math.sin(math.pi / (2 * factor * n)) ** 2, rel=1e-12), n
    for n in (16, 37, 64, 117, 163, b.MOST_PIECES):
        mu = b.grid_eigenvalues(ends, n, 1)[0]
        # The elimination's rounding grows with the matrix's condition, as N⁴:
        # at most 6 · 10⁻⁸ up to 200 pieces, a hundredth of the grid's own error there.
        assert mu == pytest.approx(4 * n * n * math.sin(math.pi / (2 * factor * n)) ** 2, rel=1e-7), n


@pytest.mark.parametrize("ends", b.ENDS)
def test_the_grid_tends_to_euler_from_below_its_gap_quartering_as_the_pieces_double(ends: str):
    euler = b.critical_n(RULER, ends)
    gaps = [(euler - b.grid_loads_n(RULER, ends, n, 1)[0]) / euler for n in (10, 20, 40, 80, 160)]
    assert all(g > 0 for g in gaps)
    for coarse, fine in itertools.pairwise(gaps):
        assert coarse / fine == pytest.approx(4, rel=0.03)
    assert (euler - b.grid_loads_n(RULER, ends, b.MOST_PIECES, 1)[0]) / euler < 1e-4


def test_the_grid_s_gap_the_page_states():
    # 5 parts in a million at 200 pieces, clamped below; about a fifth of a per cent at 10.
    euler = b.critical_n(RULER, "clamped_free")
    assert round((euler - b.grid_loads_n(RULER, "clamped_free", 200, 1)[0]) / euler * 1e6) == 5
    assert round((euler - b.grid_loads_n(RULER, "clamped_free", 10, 1)[0]) / euler * 100, 1) == 0.2
    assert b.PIECES == 20 and b.MOST_PIECES == 200
    # Each eigenvalue pinned down by halving its bracket 64 times.
    assert b._HALVINGS == 64


def test_the_second_mode_needs_nine_times_the_load_clamped_below_and_four_times_hinged():
    first, second = b.grid_loads_n(RULER, "clamped_free", b.MOST_PIECES, 2)
    assert second / first == pytest.approx(9, rel=1e-4)
    first, second = b.grid_loads_n(RULER, "pinned_pinned", b.MOST_PIECES, 2)
    assert second / first == pytest.approx(4, rel=1e-4)
    # Clamped at both ends the second shape is antisymmetric: tan(u) = u, u in (π, 3π/2).
    lo, hi = math.pi + 1e-9, 1.5 * math.pi - 1e-9
    for _ in range(100):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if math.tan(mid) < mid else (lo, mid)
    first, second = b.grid_loads_n(RULER, "clamped_clamped", b.MOST_PIECES, 2)
    assert second / first == pytest.approx((lo / math.pi) ** 2, rel=2e-4)


def test_the_elliptic_integrals_against_their_known_values_and_a_plain_sum():
    k, e = b.complete(0.0)
    assert k == pytest.approx(math.pi / 2, rel=1e-15) and e == pytest.approx(math.pi / 2, rel=1e-15)
    # K(1/√2) = Γ(1/4)²/(4√π).
    assert b.complete(math.sqrt(0.5))[0] == pytest.approx(math.gamma(0.25) ** 2 / (4 * math.sqrt(math.pi)), rel=1e-14)
    for modulus in (0.1, 0.5, 0.9, 0.95):
        for phi in (0.2, 0.9, 1.3, math.pi / 2):
            n = 20000
            step = phi / n
            f_sum = step * sum(1 / math.sqrt(1 - (modulus * math.sin((j + 0.5) * step)) ** 2) for j in range(n))
            e_sum = step * sum(math.sqrt(1 - (modulus * math.sin((j + 0.5) * step)) ** 2) for j in range(n))
            f, e = b.incomplete(phi, modulus)
            assert f == pytest.approx(f_sum, rel=1e-8) and e == pytest.approx(e_sum, rel=1e-8)
        big_k, big_e = b.complete(modulus)
        assert b.incomplete(math.pi / 2, modulus) == pytest.approx((big_k, big_e), rel=1e-14)
    assert b.incomplete(0.0, 0.5) == (0.0, 0.0)


@pytest.mark.parametrize("ratio", [1.0001, 1.02, 1.1, 1.3932, 1.7, b.MOST_RATIO])
def test_the_elastica_is_an_equilibrium_a_stepped_shooting_confirms(ratio: float):
    """From the clamp with the elastica's curvature 2kλ, Runge–Kutta lands on
    the free end with no bend left, at the tip angle, where the engine says."""
    p = b.posture(RULER, "clamped_free", ratio * b.critical_n(RULER, "clamped_free"))
    lam = math.sqrt(ratio * b.critical_n(RULER, "clamped_free") / b.stiffness_n_m2(RULER))
    th, om, x, y = _rk4_elastica(lam, 2 * lam * p.modulus, RULER.length_m)
    assert om == pytest.approx(0.0, abs=1e-9 * lam)
    assert math.degrees(th) == pytest.approx(p.end_angle_deg, abs=1e-7)
    assert x == pytest.approx(p.sideways_m, abs=1e-10)
    assert RULER.length_m - y == pytest.approx(p.drop_m, abs=1e-10)
    assert p.top_m == pytest.approx((x, y), abs=1e-10)
    assert (2 * b.complete(p.modulus)[0] / math.pi) ** 2 == pytest.approx(ratio, rel=1e-14)


def test_up_to_the_critical_load_the_ruler_stands_straight():
    for ratio in (0.0, 0.5, 0.999, 1.0):
        p = b.posture(RULER, "clamped_free", ratio * b.critical_n(RULER, "clamped_free"))
        assert not p.bowed and p.modulus == 0
        assert p.sideways_m == 0 and abs(p.drop_m) < 1e-15
        assert all(x == 0 for x, _ in p.points)
        assert [y for _, y in p.points] == pytest.approx(
            [RULER.length_m * j / b.SHAPE_STEPS for j in range(b.SHAPE_STEPS + 1)], abs=1e-15
        )


def test_just_past_the_critical_load_it_stands_far_out_the_figures_the_page_states():
    crit = b.critical_n(RULER, "clamped_free")
    # 2 % over: the top 7.5 cm out to the side, 23° off the vertical, 1.2 cm lower.
    p = b.posture(RULER, "clamped_free", 1.02 * crit)
    assert round(p.sideways_m * 100, 1) == 7.5
    assert round(p.end_angle_deg) == 23
    assert round(p.drop_m * 100, 1) == 1.2
    # 10 % over: 15 cm, half the ruler's length.
    assert round(b.posture(RULER, "clamped_free", 1.1 * crit).sideways_m * 100) == 15
    # Near the critical load the reach grows as the square root of the excess, α² ≈ 8·(P/P_cr − 1).
    q = 1.0001
    alpha = math.radians(b.posture(RULER, "clamped_free", q * crit).end_angle_deg)
    assert alpha**2 == pytest.approx(8 * (q - 1), rel=1e-3)


def test_the_three_ends_are_made_of_one_two_and_four_quarter_waves():
    ratio = 1.3
    free = b.posture(RULER, "clamped_free", ratio * b.critical_n(RULER, "clamped_free"))
    pinned = b.posture(RULER, "pinned_pinned", ratio * b.critical_n(RULER, "pinned_pinned"))
    clamped = b.posture(RULER, "clamped_clamped", ratio * b.critical_n(RULER, "clamped_clamped"))
    assert len(free.points) == b.SHAPE_STEPS + 1
    assert len(pinned.points) == 2 * b.SHAPE_STEPS + 1
    assert len(clamped.points) == 4 * b.SHAPE_STEPS + 1
    # The same angle where none bends, the same share of the length lost.
    assert pinned.end_angle_deg == pytest.approx(free.end_angle_deg) == pytest.approx(clamped.end_angle_deg)
    assert pinned.drop_m == pytest.approx(free.drop_m) == pytest.approx(clamped.drop_m)
    # A quarter wave half and a quarter as long: half the reach, and the clamped ruler's middle twice its quarter's.
    assert pinned.sideways_m == pytest.approx(free.sideways_m / 2)
    assert clamped.sideways_m == pytest.approx(free.sideways_m / 2)
    for p in (pinned, clamped):
        assert p.points[0] == pytest.approx((0.0, 0.0), abs=1e-15)
        assert p.top_m[0] == pytest.approx(0.0, abs=1e-15)
        assert p.top_m[1] == pytest.approx(RULER.length_m - p.drop_m)
        middle = p.points[len(p.points) // 2]
        assert middle[0] == pytest.approx(p.sideways_m)
        assert middle[1] == pytest.approx(p.top_m[1] / 2)
        # Symmetric about its middle.
        for (x1, y1), (x2, y2) in zip(p.points, reversed(p.points), strict=True):
            assert x1 == pytest.approx(x2, abs=1e-15) and y1 + y2 == pytest.approx(p.top_m[1])


def test_either_side_is_the_mirror_of_the_other():
    load = 1.4 * b.critical_n(RULER, "clamped_clamped")
    right = b.posture(RULER, "clamped_clamped", load, 1)
    left = b.posture(RULER, "clamped_clamped", load, -1)
    assert [(-x, y) for x, y in right.points] == left.points
    assert right.sideways_m == left.sideways_m


def test_at_the_most_load_the_ends_have_not_yet_met():
    for ends in b.ENDS:
        p = b.posture(RULER, ends, b.MOST_RATIO * b.critical_n(RULER, ends))
        assert 0 < p.top_m[1] < 0.1 * RULER.length_m
    # They would meet where a quarter wave rises no more, 2E(k) = K(k): at 2.18 times the critical load.
    lo, hi = 0.5, 0.99
    for _ in range(60):
        mid = (lo + hi) / 2
        big_k, big_e = b.complete(mid)
        lo, hi = (mid, hi) if 2 * big_e > big_k else (lo, mid)
    assert round((2 * b.complete(lo)[0] / math.pi) ** 2, 2) == 2.18


def test_the_ruler_the_grid_and_the_elastica_refuse_what_they_cannot_be():
    with pytest.raises(ValueError):
        b.Ruler(length_m=0.01)
    with pytest.raises(ValueError):
        b.Ruler(width_m=0.3)
    with pytest.raises(ValueError):
        b.Ruler(thickness_m=0.00005)
    with pytest.raises(ValueError):
        b.Ruler(width_m=0.004, thickness_m=0.005)
    with pytest.raises(ValueError):
        b.Ruler(youngs_gpa=0.5)
    with pytest.raises(ValueError):
        b.critical_n(RULER, "glued")
    with pytest.raises(ValueError):
        b.grid_eigenvalues("clamped_free", 3)
    with pytest.raises(ValueError):
        b.grid_eigenvalues("clamped_free", b.MOST_PIECES + 1)
    with pytest.raises(ValueError):
        b.grid_eigenvalues("clamped_free", 10, 5)
    with pytest.raises(ValueError):
        b.modulus_for(b.MOST_RATIO + 0.01)
    with pytest.raises(ValueError):
        b.modulus_for(-0.1)
    with pytest.raises(ValueError):
        b.posture(RULER, "clamped_free", 1.0, side=0)
    with pytest.raises(ValueError):
        b.complete(1.0)
    with pytest.raises(ValueError):
        b.incomplete(2.0, 0.5)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("buckling")
    assert [r.key for r in results] == [
        "clamped_free",
        "pinned_pinned",
        "clamped_clamped",
        "grid",
        "second_mode",
        "elastica",
    ]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The figures the cases' words give: Euler's loads, the grid's gap in parts per million.
    assert round(by_key["clamped_free"].expected, 4) == 5.8487
    assert round(by_key["clamped_free"].expected / b.G * 1000) == 596
    assert round(by_key["pinned_pinned"].expected, 3) == 23.395
    assert round(by_key["clamped_clamped"].expected, 2) == 93.58
    assert [round(by_key[k].deviation * 1e6) for k in ("clamped_free", "pinned_pinned", "clamped_clamped")] == [
        5,
        21,
        82,
    ]
    # Ten pieces: 23.2028 N, 0.82 % under Euler's.
    assert round(by_key["grid"].measured, 4) == 23.2028
    assert round((1 - by_key["grid"].measured / by_key["pinned_pinned"].expected) * 100, 2) == 0.82
    assert by_key["second_mode"].expected == 9
    assert round(by_key["second_mode"].measured, 4) == 8.9996
    # The top turned square stands 22.88 cm out, under 1.39 times the critical load.
    assert round(by_key["elastica"].measured, 2) == 22.88
    load = by_key["elastica"].setting["load_n"]
    assert isinstance(load, float)
    assert round(load / b.critical_n(RULER, "clamped_free"), 3) == 1.393
    assert round(load / b.G * 1000) == 831
