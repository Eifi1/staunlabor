"""The compass needles: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import compass_needles as e

pytestmark = pytest.mark.unit

SQUARE, TRIANGULAR = e.Disc("square"), e.Disc("triangular")


def _two(second: tuple[float, float], first: tuple[float, float], other: tuple[float, float]) -> float:
    """Two needles at the page's spacing: their energy, J."""
    p = e.place(((0.0, 0.0), second), e.SPACING_M)
    needles = e.Needles((first[0], other[0]), (first[1], other[1]), (0.0, 0.0))
    return e.mutual_eps(p, needles, e.SPACING_M) * 2 * e.unit_j(e.SPACING_M)


def test_the_discs_hold_197_and_241_needles_every_pair_counted_once():
    assert len(e.sites("square")) == 197 and len(e.sites("triangular")) == 241
    assert len(e.pairs(SQUARE).k) == 19306 == 197 * 196 // 2
    assert len(e.pairs(TRIANGULAR).k) == 28920 == 241 * 240 // 2
    # Neighbours one spacing apart on both, six round each on the triangular.
    tri = e.sites("triangular")
    assert sum(1 for x, y in tri if abs(math.hypot(x, y) - 1) < 1e-12) == 6
    assert max(math.hypot(x, y) for x, y in e.sites("square")) == 8.0


def test_the_needle_and_the_earth_are_the_page_s():
    assert (e.NEEDLE_MOMENT_A_M2, e.NEEDLE_LENGTH_M, e.NEEDLE_MASS_KG, e.DECAY_S) == (0.01, 0.02, 1e-4, 1.0)
    assert round(e.NEEDLE_INERTIA_KG_M2 * 1e9, 1) == 3.3
    assert (e.FIELD_NORTH_T, e.FIELD_EAST_T) == (21464e-9, 1391e-9)
    assert round(e.earth_t() * 1e6, 1) == 21.5
    assert round(math.degrees(math.atan2(e.FIELD_EAST_T, e.FIELD_NORTH_T)), 1) == 3.7
    assert (e.MAGNET_MOMENT_A_M2, e.MAGNET_HEIGHT_M, e.SPACING_M) == (1.0, 0.03, 0.025)


def test_a_needle_s_field_is_the_dipole_s_twice_as_strong_ahead_as_beside():
    p = e.place(((0.0, 0.0), (0.0, 1.0), (1.0, 0.0)), e.SPACING_M)
    # The first points north, the others east and west: only the first's field counts at them.
    bx, by = e.fields_t(p, (0.0, 0.0, 0.0), (1.0, 0.0, 0.0), None)
    unit = e.neighbour_field_t(e.SPACING_M)
    # Ahead (north of it), the other two's fields at it cancel nothing there: count them off.
    ahead = (bx[1] - e.FIELD_EAST_T, by[1] - e.FIELD_NORTH_T)
    beside = (bx[2] - e.FIELD_EAST_T, by[2] - e.FIELD_NORTH_T)
    assert math.isclose(ahead[1], 2 * unit, rel_tol=1e-12) and abs(ahead[0]) < 1e-20
    assert math.isclose(beside[1], -unit, rel_tol=1e-12) and abs(beside[0]) < 1e-20


def test_two_needles_end_to_end_bind_by_2_epsilon_side_by_side_opposite_by_one():
    unit = e.unit_j(e.SPACING_M)
    assert math.isclose(_two((0.0, 1.0), (0.0, 1.0), (0.0, 1.0)), -2 * unit, rel_tol=1e-12)
    assert math.isclose(_two((0.0, 1.0), (0.0, 1.0), (0.0, -1.0)), 2 * unit, rel_tol=1e-12)
    assert math.isclose(_two((0.0, 1.0), (1.0, 0.0), (-1.0, 0.0)), -unit, rel_tol=1e-12)
    assert math.isclose(_two((0.0, 1.0), (1.0, 0.0), (1.0, 0.0)), unit, rel_tol=1e-12)
    assert round(unit * 1e6, 2) == 0.64


def test_the_neighbours_field_is_64_ut_three_times_the_earth_s_and_equal_at_3_6_cm():
    assert round(e.neighbour_field_t(0.025) * 1e6) == 64
    assert round(e.neighbour_field_t(0.025) / e.earth_t(), 2) == 2.98
    equal = (e.MU0_OVER_4PI * e.NEEDLE_MOMENT_A_M2 / e.earth_t()) ** (1 / 3)
    assert round(100 * equal, 1) == 3.6
    # Twice as far, eight times weaker.
    assert math.isclose(e.neighbour_field_t(0.025) / e.neighbour_field_t(0.05), 8.0)


def test_the_endless_lattices_are_batle_and_ciftja_s_to_a_few_millionths():
    assert math.isclose(e.lattice_energy_eps("square", "rows"), -2.54944, rel_tol=1e-5)
    assert math.isclose(e.lattice_energy_eps("triangular", "parallel"), -2.75854, rel_tol=1e-5)
    assert round(e.ground_eps("square"), 3) == -2.549 and round(e.ground_eps("triangular"), 3) == -2.759
    # The square lattice all parallel: Stanković et al.'s −2.26, above the rows.
    assert round(e.lattice_energy_eps("square", "parallel"), 2) == -2.26
    # The sheet beyond the circle: the parallel sum hardly moves from 50 to 100 spacings; the rows need none.
    assert abs(e.lattice_energy_eps("triangular", "parallel", 50.0) - e.ground_eps("triangular")) < 2e-4
    assert abs(e.lattice_energy_eps("square", "rows", 50.0) - e.ground_eps("square")) < 2e-4


def test_a_lone_needle_swings_once_in_0_79_s_and_the_step_keeps_its_rate():
    assert round(e.swing_s(), 2) == 0.79
    by_check = {r.key: r for r in checks.results("compass")}["swing"]
    assert by_check.deviation < 1e-4


def test_the_magnet_pushes_the_needles_ends_away_strongest_1_5_cm_from_under_it():
    magnet = e.Magnet(0.0, 0.0)
    fx, fy = e.magnet_field_t(0.015, 0.0, magnet)
    assert fx > 0 and fy == 0 and e.magnet_field_t(0.0, 0.0, magnet) == (0.0, 0.0)
    assert round(fx * 1000, 1) == 3.2 and round(fx / e.earth_t(), -1) == 150
    near = [e.magnet_field_t(rho, 0.0, magnet)[0] for rho in (0.0149, 0.0151)]
    assert all(f < fx for f in near)
    assert math.isclose(fx, 3 * 1e-7 * 1.0 * 0.03 * 0.015 / (0.015**2 + 0.03**2) ** 2.5, rel_tol=1e-12)


def test_the_step_cuts_a_frame_into_five_of_3_3_ms_and_keeps_the_needles_unit_long():
    p = e.pairs(SQUARE)
    stirred = e.stir(p.count, 1)
    assert math.ceil(e.FRAME_S / e.STEP_S) == 5
    after = e.advance(p, stirred, e.FRAME_S, e.Magnet(0.02, 0.0))
    assert after.t == e.FRAME_S
    assert max(abs(x * x + y * y - 1) for x, y in zip(after.east, after.north, strict=True)) < 1e-14
    assert e.advance(p, stirred, 0.0) is stirred


def test_two_needles_let_go_at_right_angles_settle_end_to_end():
    p = e.place(((0.0, 0.0), (0.0, 1.0)), e.SPACING_M)
    later = e.Needles((1.0, 0.0), (0.0, 1.0), (0.0, 0.0))
    for _ in range(10):
        later = e.advance(p, later, 1.0)
    assert e.fastest_spin(later) < 1e-2
    assert later.north[0] > 0.999 and later.north[1] > 0.999
    assert math.isclose(e.mutual_eps(p, later, e.SPACING_M) * 2, -2, rel_tol=1e-3)


def test_stirring_turns_them_every_which_way_and_a_seed_repeats():
    a, b = e.stir(500, 3), e.stir(500, 3)
    assert a == b and a != e.stir(500, 4)
    angles = [math.atan2(q, x) for x, q in zip(a.east, a.north, strict=True)]
    quarters = [sum(1 for t in angles if k * math.pi / 2 <= t + math.pi < (k + 1) * math.pi / 2) for k in range(4)]
    assert min(quarters) > 100
    assert all(w == 0 for w in a.spin)


def test_the_arrangements_by_hand_and_where_north_takes_over():
    pts = e.sites("square")
    rows = e.arranged("square", pts, "rows")
    assert set(rows.east) == {1.0, -1.0} and set(rows.north) == {0.0}
    whirl = e.arranged("triangular", e.sites("triangular"), "whirl")
    assert (whirl.east[120], whirl.north[120]) == (0.0, 1.0)
    sq = {a: e.arrangement_energy("square", a).mutual_eps for a in e.ARRANGEMENTS}
    tri = {a: e.arrangement_energy("triangular", a).mutual_eps for a in e.ARRANGEMENTS}
    assert [round(sq[a], 2) for a in ("north", "rows", "whirl")] == [-1.76, -2.35, -2.12]
    assert [round(tri[a], 2) for a in ("north", "rows", "whirl")] == [-2.2, -1.91, -2.63]
    # The disc's edges: every arrangement above the endless lattice's lowest.
    assert max(sq.values()) < 0 and min(sq.values()) > e.ground_eps("square")
    assert min(tri.values()) > e.ground_eps("triangular")
    assert round(100 * e.takeover_m("square", "rows"), 1) == 3.0
    assert round(100 * e.takeover_m("square", "whirl"), 1) == 2.6
    assert round(100 * e.takeover_m("triangular", "whirl"), 1) == 2.7
    assert e.takeover_m("triangular", "rows") is None


def test_the_figures_are_the_functions_answers():
    f = e.figures(TRIANGULAR)
    assert f.needles == 241 and f.ground_eps == e.ground_eps("triangular")
    assert f.whirl_takeover_cm == 100 * e.takeover_m("triangular", "whirl") and f.rows_takeover_cm is None
    assert round(f.unit_uj, 2) == 0.64 and round(f.earth_share, 2) == 0.34


def test_a_run_samples_every_frame_and_the_magnet_stirs_while_held():
    held = e.run(e.Disc("square", 0.08), 2, 0.1, (e.Magnet(0.0, 0.0), 0.05))
    free = e.run(e.Disc("square", 0.08), 2, 0.1)
    assert len(held.t) == 7 and held.t[0] == 0.0
    assert held.mutual_eps[0] == free.mutual_eps[0] and held.end != free.end
    # Far apart, the Earth already turns them north within a tenth of a second.
    assert free.earth_eps[-1] < free.earth_eps[0]


def test_the_engine_refuses_what_the_disc_cannot_be():
    with pytest.raises(ValueError, match="square or triangular"):
        e.Disc("hexagonal")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match=r"2\.5 cm to 8 cm"):
        e.Disc("square", 0.02)
    with pytest.raises(ValueError, match="100 spacings"):
        e.sites("square", 101.0)
    with pytest.raises(ValueError, match="one needle at least"):
        e.place((), 0.025)
    with pytest.raises(ValueError, match="share a pivot"):
        e.place(((0.0, 0.0), (0.0, 0.0)), 0.025)
    with pytest.raises(ValueError, match="2³² − 1"):
        e.stir(3, -1)
    with pytest.raises(ValueError, match="one to 10 000"):
        e.stir(0, 1)
    with pytest.raises(ValueError, match="north, in rows or in a whirl"):
        e.arranged("square", ((0.0, 0.0),), "chaos")
    p = e.place(((0.0, 0.0),), 0.025)
    with pytest.raises(ValueError, match="needs a direction"):
        e.advance(p, e.stir(2, 1), 0.01)
    with pytest.raises(ValueError, match="0 to 1 s"):
        e.advance(p, e.stir(1, 1), 1.5)
    with pytest.raises(ValueError, match="rows or parallel"):
        e.lattice_energy_eps("square", "whirl")
    with pytest.raises(ValueError, match="two spacings"):
        e.lattice_energy_eps("square", "rows", 1.0)
    with pytest.raises(ValueError, match="two minutes"):
        e.run(SQUARE, 1, 0.0)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("compass")
    assert [r.key for r in results] == ["field", "pair", "square", "triangular", "swing"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by = {r.key: r for r in results}
    # The numbers the cases' words give.
    assert round(by["field"].measured, 1) == 84.7
    assert round(by["pair"].measured, 2) == 1.28
    assert round(by["square"].measured, 6) == -2.549446
    assert round(by["triangular"].measured, 6) == -2.758549
    assert round(by["swing"].measured, 4) == 0.7883
    assert [r.derived for r in results] == [False, True, False, False, True]


def test_the_prose_s_remaining_figures_hold():
    # Two needles 2 cm long end to end at 2.5 cm, as two pairs of poles at their
    # tips (an evenly magnetised needle), against two points: 2.8 times.
    a, ell = e.SPACING_M, e.NEEDLE_LENGTH_M
    poles = (a**3 / ell**2) * (2 / a - 1 / (a - ell) - 1 / (a + ell))
    assert round(poles / -2, 1) == 2.8
    # The lowest of the endless lattices beats each disc's arrangement: the edges cost.
    assert round(e.arrangement_energy("triangular", "whirl").mutual_eps, 2) == -2.63
    assert round(e.arrangement_energy("triangular", "north").mutual_eps, 2) == -2.2
    # The sources say what the page says of them.
    said = " ".join(s.quote for c in checks.cases("compass") for s in c.sources)
    for words in ("−2.54944", "−2.75854", "vortex state is energetically favored", "21464", "1391", "𝜔0² = µ𝐵/𝐼"):
        assert words in said, words
