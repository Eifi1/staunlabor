"""The Faraday cage: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import cage as c

pytestmark = pytest.mark.unit

EVERY = (*c.BARS, c.SHELL)


def _cylinder(x: float, y: float) -> tuple[float, float]:
    """A conducting cylinder of radius 1 in a unit field along x, outside it:
    ``φ = −(r − 1/r)·cos θ``, its field by hand."""
    r2 = x * x + y * y
    return 1 + (x * x - y * y) / (r2 * r2), 2 * x * y / (r2 * r2)


def test_the_grid_reaches_from_a_twentieth_of_the_radius_to_54_radii():
    rs = c.radii()
    assert len(rs) == c.ROWS == 134
    assert rs[c.RING] == 1.0
    assert rs[0] == pytest.approx(0.0506, abs=1e-4)
    assert rs[-1] == pytest.approx(53.48, abs=0.01)
    assert c.AROUND == 120 and c.COLUMNS == 31


def test_a_bar_is_a_held_point_that_acts_as_a_wire_a_hundredth_of_the_radius_thick():
    assert round(c.POINT_RADIUS, 5) == 0.19851
    assert c.bar_radius_share() == pytest.approx(0.0104, abs=1e-4)
    figures = c.figures(c.Cage())
    assert figures.bar_radius_m == pytest.approx(0.0104, abs=1e-4)
    assert round(figures.bar_radius_m * 200, 1) == 2.1, "2.1 cm thick"
    assert round(figures.spacing_m * 100, 1) == 52.4


def test_the_bars_stand_on_the_grid_s_points_and_the_shell_on_every_one():
    assert c.held(12) == (0, 10, 20, 30)
    assert c.held(10) == (0, 12, 24)
    assert c.held(c.SHELL) == tuple(range(31))
    for bars in c.BARS:
        assert c.AROUND % bars == 0 and bars % 2 == 0


def test_every_cage_settles_within_350_sweeps_and_rounding_is_what_is_left():
    for bars in EVERY:
        relaxed = c.relax(bars)
        assert 300 < relaxed.settled_after <= 350, bars
        assert relaxed.last_change < 2e-13, bars


def test_the_grid_s_uniform_field_is_its_own_mean_of_neighbours():
    """``λ^i·cos(j·step)`` is the five-point stencil's ``r·cos θ``: the mean of
    its four neighbours is itself, and λ is ``e^step`` to the step's cube."""
    lam, h = c.LAMBDA, c.STEP
    for i, j in ((3, 2), (10, 7)):
        here = lam**i * math.cos(j * h)
        around = lam ** (i + 1) * math.cos(j * h) + lam ** (i - 1) * math.cos(j * h)
        around += lam**i * (math.cos((j + 1) * h) + math.cos((j - 1) * h))
        assert around / 4 == pytest.approx(here, rel=1e-13)
    assert math.log(lam) == pytest.approx(h, rel=h * h / 10)


def test_a_closed_shell_lets_no_field_in_though_the_relaxation_starts_with_it_there():
    relaxed = c.relax(c.SHELL)
    start = c.start(c.SHELL)
    assert start[0] < -0.05, "the outside field is inside too, before the first sweep"
    inside = range(c.RING * c.COLUMNS)
    assert max(abs(relaxed.phi[p]) for p in inside) < 1e-12
    assert max(math.hypot(relaxed.radial[p], relaxed.turning[p]) for p in inside) < 1e-12
    assert c.centre_share(relaxed) == pytest.approx(0.0, abs=1e-12)
    for x, y in ((0.0, 0.0), (0.5, 0.3), (-0.7, 0.6), (0.2, -0.9)):
        assert math.hypot(*c.field(relaxed, x, y)) < 1e-12


def test_at_the_shell_facing_the_field_it_is_twice_the_outside_field():
    relaxed = c.relax(c.SHELL)
    assert c.surface_share(relaxed) == pytest.approx(2.0, abs=3e-4)
    assert round(c.surface_share(relaxed), 3) == 2.000
    # The wall 54 radii away and the grid's step move it by 1.2 · 10⁻⁴.
    assert c.surface_share(relaxed) / 2 - 1 == pytest.approx(1.2e-4, abs=0.05e-4)
    assert c.figures(c.Cage(bars=c.SHELL)).surface_share == pytest.approx(2.0, abs=3e-4)


def test_round_the_shell_the_field_is_the_conducting_cylinder_s():
    """The grid against ``φ = −E₀(r − R²/r)·cos θ`` from a cell outside the
    shell outwards, to half a per cent of the outside field."""
    relaxed = c.relax(c.SHELL)
    for x, y in ((1.2, 0.0), (0.0, 1.2), (1.0, 1.0), (-1.5, 0.4), (0.3, -1.6), (2.0, 0.0), (1.4, 1.4)):
        ex, ey = c.field(relaxed, x, y)
        hx, hy = _cylinder(x, y)
        assert ex == pytest.approx(hx, abs=5e-3), (x, y)
        assert ey == pytest.approx(hy, abs=5e-3), (x, y)


def test_a_cage_of_bars_lets_in_26_10_5_and_1_8_percent_with_12_24_and_60_bars():
    shares = {bars: c.centre_share(c.relax(bars)) for bars in (12, 24, 60)}
    assert round(shares[12] * 100) == 26
    assert round(shares[24] * 100, 1) == 10.5
    assert round(shares[60] * 100, 1) == 1.8
    assert c.figures(c.Cage()).centre_v_m == pytest.approx(25_919, abs=1)


def test_the_field_left_inside_is_uniform_away_from_the_bars():
    relaxed = c.relax(12)
    middle = c.centre_share(relaxed)
    for x, y in ((0.3, 0.2), (-0.4, 0.1), (0.1, -0.45), (0.0, 0.3)):
        ex, ey = c.field(relaxed, x, y)
        assert ex == pytest.approx(middle, rel=2e-3)
        assert abs(ey) < 2e-3 * middle


def test_fewer_bars_let_in_more_and_every_cage_less_than_none():
    shares = [c.centre_share(c.relax(bars)) for bars in c.BARS]
    assert all(a > b for a, b in itertools.pairwise(shares))
    assert 0 < shares[-1] < shares[0] < 1


def test_doubling_the_bars_from_12_to_24_leaves_0_40_of_the_field_not_an_exponential_sliver():
    ratio = c.centre_share(c.relax(24)) / c.centre_share(c.relax(12))
    assert round(ratio, 2) == 0.40
    # An exponential in the spacing would leave e^(−2π·(12 → 24 bars)) ≈ a thousandth.
    assert ratio > 100 * math.exp(-2 * math.pi)


def test_chapman_hewett_and_trefethen_s_formula_agrees_to_1_2_percent_up_to_24_bars():
    for bars in c.BARS:
        grid = c.centre_share(c.relax(bars))
        formula = c.homogenized_share(bars)
        if bars <= 24:
            assert grid == pytest.approx(formula, rel=0.012), bars
    # Sixty bars a grid step apart are wider than thin: the grid gives 18 % more.
    assert c.centre_share(c.relax(60)) / c.homogenized_share(60) == pytest.approx(1.18, abs=0.005)


def test_the_formula_is_written_as_its_authors_wrote_it():
    """(5.14) with ``r·n`` the bars' radius times their number: at their own
    Table 5.1's n = 10, r = 0.01 it gives 0.1577 for ``|zs| = 2``."""
    rn = 0.01 * 10
    assert 0.5 / (1 + 10 / (2 * math.log(1 / rn))) == pytest.approx(0.1577, abs=1e-4)


def test_the_bars_ripple_dies_inwards_as_the_grid_s_own_power_of_r():
    """The four-bar cage's ``cos 3θ`` part, as the check reads it: on the grid
    it falls by ``λ₃`` a row, ``cosh(ln λ₃) = 2 − cos(3·step)`` (to 10⁻⁴: the
    innermost row's uniform-field rule bends it a little that far in), and
    that is ``r³`` to 0.7 % over twenty rows. At the innermost row it is down
    to ``(r/R)³``, about 10⁻⁴ of what it is at the ring."""
    phi = c.relax(4).phi

    def part(row: int) -> float:
        total = sum(
            (0.5 if j in (0, c.QUARTER) else 1.0) * phi[row * c.COLUMNS + j] * math.cos(3 * j * c.STEP)
            for j in range(c.COLUMNS)
        )
        return 2 * total / c.QUARTER

    near, deep = part(c.RING - 10), part(c.RING - 30)
    own = math.acosh(2 - math.cos(3 * c.STEP))
    assert deep / near == pytest.approx(math.exp(-20 * own), rel=1e-4)
    assert deep / near == pytest.approx(math.exp(-3 * 20 * c.STEP), rel=0.008)
    assert c.radii()[0] ** 3 == pytest.approx(1.3e-4, abs=0.05e-4)


def test_feynman_s_ripple_falls_535_times_in_a_bar_spacing():
    assert round(math.exp(2 * math.pi)) == 535


def test_the_field_is_mirrored_across_both_middle_lines():
    relaxed = c.relax(12)
    for x, y in ((0.7, 0.5), (1.3, 0.2), (0.2, 0.9)):
        ex, ey = c.field(relaxed, x, y)
        for sx, sy in ((-1, 1), (1, -1), (-1, -1)):
            mx, my = c.field(relaxed, sx * x, sy * y)
            assert mx == pytest.approx(ex, rel=1e-12)
            assert my == pytest.approx(sx * sy * ey, rel=1e-12)


def test_far_from_the_cage_the_outside_field_is_left():
    relaxed = c.relax(12)
    ex, ey = c.field(relaxed, 20.0, 5.0)
    assert ex == pytest.approx(1.0, abs=5e-3) and abs(ey) < 5e-3


def test_the_field_and_size_only_scale_the_answer():
    small = c.figures(c.Cage(radius_m=0.5, field_v_m=2e4))
    big = c.figures(c.Cage(radius_m=2.0, field_v_m=1e6))
    assert small.centre_share == big.centre_share
    assert big.centre_v_m == pytest.approx(small.centre_v_m * 50)
    assert big.spacing_m == pytest.approx(small.spacing_m * 4)


def test_the_shell_has_no_spacing_and_a_cage_no_surface_figure():
    shell = c.figures(c.Cage(bars=c.SHELL))
    assert shell.spacing_m is None and shell.homogenized_share is None
    assert c.figures(c.Cage()).surface_share is None


def test_the_cage_refuses_what_its_grid_cannot_hold():
    for bad in ({"bars": 7}, {"bars": 16}, {"bars": 2}, {"radius_m": 0.1}, {"field_v_m": 10.0}):
        with pytest.raises(ValueError):
            c.Cage(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        c.held(14)


def test_its_six_checks_hold():
    results = checks.results("cage")
    assert [r.key for r in results] == ["shell_inside", "shell_surface", "cage_centre", "doubling", "ripple", "settled"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    assert by_key["shell_inside"].measured < 1e-12
    centre = by_key["cage_centre"]
    assert (round(centre.measured * 100, 1), round(centre.expected * 100, 1)) == (25.9, 25.8)
    assert round(centre.deviation * 100, 1) == 0.6
    doubling = by_key["doubling"]
    assert (round(doubling.measured, 3), round(doubling.expected, 3)) == (0.405, 0.403)
    assert round(by_key["ripple"].deviation * 100, 1) == 0.7
    settled = by_key["settled"]
    assert round(settled.expected, 2) == -147.04 and settled.deviation < 1e-12


def test_the_checks_rings_and_point_lie_where_their_words_say():
    assert round(math.exp(-10 * c.STEP), 2) == 0.59
    assert round(math.exp(-30 * c.STEP), 2) == 0.21
    assert round(math.exp(13 * c.STEP), 2) == 1.98
