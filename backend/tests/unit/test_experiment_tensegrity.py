"""The tensegrity prism's engine against the statics its page states.

Every figure in the page's catalogue sentences is asserted here: Burkhardt's
7 in (177.8 mm) sticks and 3 in (76.2 mm) end strings, a triangle's circle of
43.99 mm, the side strings just fitting at 157.82 mm, 6.2135 in, shortest at
150°; tied 1 mm shorter, the prism settling at 44.07 mm and 156.1 mm high,
the side strings pulling 3.41 N, the end strings 0.95 N, the sticks pushing
3.84 N, the force densities 21.6, 12.5 and −21.6 N/m, √3 to 1; 11.1 mm between
the sticks; the hand's 50.2 mN·m at 140° and 160° (the top 1.2 mm higher,
0.9 mm lower), 0.42 N·m and 13.3 N at 120°, the sticks 1.6 mm apart at 165°;
0.218 N·m a radian, 3.8 mN·m a degree; the stiffness matrix's six naught
eigenvalues, the twist mode's 73.4 N/m, the strings' from 5.08 kN/m, the
sticks' 5.66 MN/m; just fitting, seven naught and no pull; a millimetre long,
free from 132.3° to 167.7°, nine naught; 3 mm short, 10.35 N and 223 N/m;
Pellegrino's nine equal strings at 1.4679 (111.85 mm); every corner in
balance with the hand's push; the torque the energy's slope; the
eigenvalues against the matrix's trace and size; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import tensegrity, tensegrity_figures

pytestmark = pytest.mark.unit

PAGE = tensegrity.Prism()
FITS = tensegrity.Prism(tighten_m=0.0)
LOOSE = tensegrity.Prism(tighten_m=-0.001)
TIGHT = tensegrity.Prism(tighten_m=0.003)
MM = 1000


def _energy(p: tensegrity.Prism, twist_deg: float) -> float:
    """The strings' energy ``Σ ½·(EA/l₀)·(l − l₀)²`` of the shape the prism settles in."""
    s = tensegrity.shape(p, twist_deg)
    side, end = tensegrity.rest_side_m(p), p.end_m
    return 3 * s.side_n**2 * side / (2 * tensegrity.LINE_EA_N) + 6 * s.end_n**2 * end / (2 * tensegrity.LINE_EA_N)


def test_burkhardt_s_model_s_side_strings_just_fit_at_6_2135_inches():
    assert PAGE.strut_m == pytest.approx(0.1778, abs=1e-15) and PAGE.end_m == pytest.approx(0.0762, abs=1e-15)
    assert tensegrity.DOWEL_M == 0.008 and PAGE.tighten_m == 0.001
    assert f"{tensegrity.radius_m(PAGE) * MM:.2f}" == "43.99"
    f = tensegrity_figures(PAGE)
    assert f"{f.shortest_side_m * MM:.2f}" == "157.82"
    assert f"{f.shortest_side_m / tensegrity.INCH_M:.4f}" == "6.2135"
    assert f"{f.rest_side_m * MM:.2f}" == "156.82"
    # Shortest at 150° and nowhere else: the side string over the twist, the end strings just taut.
    r0 = tensegrity.radius_m(PAGE)
    lengths = {d: tensegrity.side_m(PAGE, r0, math.radians(d)) for d in range(90, 171)}
    assert min(lengths, key=lengths.__getitem__) == 150
    assert lengths[150] == pytest.approx(f.shortest_side_m, rel=1e-15)


def test_tied_a_millimetre_short_it_settles_pulling_3_41_n_pushing_3_84_n():
    f = tensegrity_figures(PAGE)
    r = f.rest
    assert not f.held and f.now == r and r.twist_deg == 150.0 and not r.slack
    assert f"{r.radius_m * MM:.2f}" == "44.07" and f"{r.height_m * MM:.1f}" == "156.1"
    assert f"{r.side_n:.2f}" == "3.41" and f"{r.end_n:.2f}" == "0.95" and f"{r.strut_n:.2f}" == "3.84"
    assert abs(r.torque_nm) < 1e-15
    assert f"{f.q_side:.1f}" == "21.6" and f"{f.q_end:.1f}" == "12.5" and f"{f.q_strut:.1f}" == "-21.6"
    assert f.q_side / f.q_end == pytest.approx(math.sqrt(3), rel=1e-12) and f.q_strut == -f.q_side
    # The strings stretch 0.6 %: nylon, not rubber.
    assert 0.005 < r.side_n / tensegrity.LINE_EA_N < 0.007
    assert f"{f.gap_m * MM:.1f}" == "11.1"


def test_every_corner_balances_the_hand_s_push():
    """The members' forces at each corner: naught along the radius and upright,
    and round the axis the hand's push, ``M/(3r)`` at each top corner and its
    opposite at each foot."""
    for twist in (120.0, 150.0, 163.0):
        s = tensegrity.shape(PAGE, twist)
        x = tensegrity.corners(s)
        forces = [[0.0, 0.0, 0.0] for _ in range(6)]
        for i, j, kind in tensegrity.MEMBERS:
            pull, _ = tensegrity._member(PAGE, s, kind)
            d = [x[j][c] - x[i][c] for c in range(3)]
            length = math.sqrt(sum(v * v for v in d))
            for c in range(3):
                forces[i][c] += pull * d[c] / length
                forces[j][c] -= pull * d[c] / length
        for k, (f, (cx, cy, _)) in enumerate(zip(forces, x, strict=True)):
            radial = (f[0] * cx + f[1] * cy) / s.radius_m
            round_ = (-f[0] * cy + f[1] * cx) / s.radius_m
            assert abs(radial) < 1e-9 and abs(f[2]) < 1e-9
            # The members push the top on round the way the hand turns it back.
            expected = -s.torque_nm / (3 * s.radius_m) if k >= 3 else s.torque_nm / (3 * s.radius_m)
            assert round_ == pytest.approx(expected, abs=1e-9)


def test_turned_by_hand_it_pushes_back_towards_150_degrees():
    rest = tensegrity.shape(PAGE, 150.0)
    back, on = tensegrity.shape(PAGE, 140.0), tensegrity.shape(PAGE, 160.0)
    assert f"{-back.torque_nm * 1000:.1f}" == "50.2" and f"{on.torque_nm * 1000:.1f}" == "50.2"
    assert f"{(back.height_m - rest.height_m) * MM:.1f}" == "1.2"
    assert f"{(on.height_m - rest.height_m) * MM:.1f}" == "-0.9"
    far = tensegrity.shape(PAGE, 120.0)
    assert f"{-far.torque_nm:.2f}" == "0.42" and f"{far.side_n:.1f}" == "13.3"
    assert f"{tensegrity.strut_gap_m(tensegrity.shape(PAGE, 165.0)) * MM:.1f}" == "1.6"
    # Let go anywhere, it turns back to 150°.
    for start in (100.0, 120.0, 149.0, 151.0, 170.0):
        assert tensegrity.let_go(PAGE, start) == pytest.approx(150.0, abs=1e-9)


def test_the_torque_is_the_energy_s_slope_and_its_slope_0_218_n_m_a_radian():
    for twist in (110.0, 135.0, 158.0):
        step = 1e-4
        slope = (_energy(PAGE, twist + step) - _energy(PAGE, twist - step)) / (2 * math.radians(step))
        assert tensegrity.shape(PAGE, twist).torque_nm == pytest.approx(slope, rel=1e-5)
    f = tensegrity_figures(PAGE)
    assert f"{f.stiffness_nm:.3f}" == "0.218" and f"{f.stiffness_nm * math.pi / 180 * 1000:.1f}" == "3.8"
    step = 0.01
    measured = (tensegrity.shape(PAGE, 150 + step).torque_nm - tensegrity.shape(PAGE, 150 - step).torque_nm) / (
        2 * math.radians(step)
    )
    assert measured == pytest.approx(f.stiffness_nm, rel=1e-6)


def test_the_stiffness_matrix_has_six_naught_eigenvalues_and_the_twist_s_73_4_n_m():
    f = tensegrity_figures(PAGE)
    assert f.zero_modes == 6 and f.modes[:6] == [0.0] * 6
    assert f"{f.twist_mode:.1f}" == "73.4"
    assert f"{f.modes[7] / 1000:.2f}" == "5.08" and f"{f.modes[-1] / 1e6:.2f}" == "5.66"
    assert f.modes == sorted(f.modes)


def test_the_eigenvalues_add_up_to_the_matrix_s_trace_and_size():
    for p in (PAGE, FITS, LOOSE):
        s = tensegrity.shape(p, 150.0)
        k = tensegrity.stiffness_matrix(p, s)
        assert all(k[i][j] == pytest.approx(k[j][i], abs=1e-9) for i in range(18) for j in range(18))
        values = tensegrity.eigenvalues(k)
        trace = sum(k[i][i] for i in range(18))
        squares = sum(v * v for row in k for v in row)
        assert sum(values) == pytest.approx(trace, rel=1e-12)
        assert sum(v * v for v in values) == pytest.approx(squares, rel=1e-12)
        # Moved as a whole, along x, or turned about the axis, the prism resists nothing.
        x = tensegrity.corners(s)
        for move in ([1.0, 0.0, 0.0] * 6, [w for c in x for w in (-c[1], c[0], 0.0)]):
            pushed = [sum(k[i][j] * move[j] for j in range(18)) for i in range(18)]
            assert max(abs(v) for v in pushed) < 1e-6


def test_just_fitting_it_stands_without_a_pull_and_its_twist_costs_nothing():
    f = tensegrity_figures(FITS)
    assert f.rest.side_n == f.rest.end_n == f.rest.strut_n == 0.0 and f.free_range_deg is None
    assert f.zero_modes == 7 and f.twist_mode == 0.0 and f.stiffness_nm == 0.0
    assert tensegrity.let_go(FITS, 120.0) == pytest.approx(150.0, abs=1e-5)


def test_a_millimetre_too_long_it_turns_freely_from_132_3_to_167_7_degrees():
    f = tensegrity_figures(LOOSE)
    lo, hi = f.free_range_deg
    assert f"{lo:.1f}" == "132.3" and f"{hi:.1f}" == "167.7" and f"{(hi - lo) / 2:.1f}" == "17.7"
    assert f.zero_modes == 9 and f.rest.slack and f.rest.side_n == 0.0
    # Inside the range every string hangs slack and the hand feels nothing; outside, the side strings pull.
    assert tensegrity.shape(LOOSE, lo + 0.01).torque_nm == 0.0 and tensegrity.shape(LOOSE, hi - 0.01).slack
    assert tensegrity.shape(LOOSE, lo - 0.5).torque_nm < 0 < tensegrity.shape(LOOSE, hi + 0.5).torque_nm
    assert tensegrity.let_go(LOOSE, 120.0) == pytest.approx(lo, abs=1e-9)
    assert tensegrity.let_go(LOOSE, 145.0) == 145.0
    # Never taut at all: the whole turn is free.
    never = tensegrity.Prism(strut_m=0.4, end_m=0.04, tighten_m=-0.01)
    assert tensegrity.free_range_deg(never) == (-30.0, 330.0)


def test_tied_3_mm_short_three_times_the_pull_three_times_the_eigenvalue():
    f, g = tensegrity_figures(TIGHT), tensegrity_figures(PAGE)
    assert f"{f.rest.side_n:.2f}" == "10.35" and f"{f.twist_mode:.0f}" == "223"
    assert f.twist_mode / g.twist_mode == pytest.approx(f.rest.side_n / g.rest.side_n, rel=1e-2)
    assert f"{f.rest.side_n / g.rest.side_n:.2f}" == "3.03" and f"{f.twist_mode / g.twist_mode:.2f}" == "3.04"


def test_nine_equal_strings_take_sticks_1_4679_times_as_long():
    ratio = math.sqrt(1 + 2 / math.sqrt(3))
    assert f"{ratio:.4f}" == "1.4679" and f"{ratio * 76.2:.2f}" == "111.85"
    equal = tensegrity.Prism(strut_m=ratio * tensegrity.END_M, tighten_m=0.0)
    assert tensegrity.shortest_side_m(equal) == pytest.approx(tensegrity.END_M, rel=1e-12)


def test_the_engine_refuses_what_no_prism_can_be():
    with pytest.raises(ValueError, match="10 to 40 cm"):
        tensegrity.Prism(strut_m=0.05)
    with pytest.raises(ValueError, match="4 to 15 cm"):
        tensegrity.Prism(end_m=0.2)
    with pytest.raises(ValueError, match=r"1\.4 times"):
        tensegrity.Prism(strut_m=0.1, end_m=0.1)
    with pytest.raises(ValueError, match="1 cm longer to 5 mm shorter"):
        tensegrity.Prism(tighten_m=0.006)
    with pytest.raises(ValueError, match="1 cm longer to 5 mm shorter"):
        tensegrity.Prism(tighten_m=math.nan)
    with pytest.raises(ValueError, match="90° to 170°"):
        tensegrity.shape(PAGE, 175.0)
    with pytest.raises(ValueError, match="90° to 170°"):
        tensegrity_figures(PAGE, 80.0)


def test_the_six_checks_hold():
    found = results("tensegrity")
    assert [r.key for r in found] == ["burkhardt", "twist", "equal", "self_stress", "no_prestress", "prestress"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("tensegrity")}
    assert f"{found['burkhardt'].expected / tensegrity.INCH_M:.4f}" == "6.2135"
    assert f"{(found['burkhardt'].expected / tensegrity.INCH_M) ** 2:.4f}" == "38.6077"
    assert f"{found['burkhardt'].expected * MM:.2f}" == "157.82"
    assert found["twist"].expected == pytest.approx(150.0, abs=1e-12) and found["twist"].setting["twist_deg"] == 120.0
    assert f"{found['equal'].measured:.5f}" == "1.00016" and f"{found['equal'].deviation:.1e}" == "1.6e-04"
    assert f"{0.0005 * 1.468:.1e}" == "7.3e-04"
    assert f"{found['self_stress'].expected:.4f}" == "1.7321"
    assert f"{found['no_prestress'].measured:.1e}" == "1.2e-10"
    f = tensegrity_figures(FITS)
    assert f"{max(f.modes) / 1e6:.1f}" == "5.7"
    assert f"{found['prestress'].expected:.2f}" == "73.42" and f"{found['prestress'].deviation:.1e}" == "1.7e-05"
    s = tensegrity.shape(PAGE, 150.0)
    work = 3 * s.side_n * math.sqrt(3) * s.radius_m**2 / s.side_m
    assert f"{work:.4f}" == "0.2181" and f"{s.side_m * MM:.2f}" == "157.75"
    assert f"{work / found['prestress'].expected * 1000:.3f}" == "2.971"
    for r in found.values():
        assert r.setting["strut_m"] in (tensegrity.STRUT_M, 1.468 * tensegrity.END_M)
        assert r.setting["end_m"] == tensegrity.END_M
