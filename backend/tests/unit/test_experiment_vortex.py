"""The vortex street: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the liquids,
water at 1.00 mm²/s and sunflower oil at 53.5, 53 times as much; the page's
start, a rod 2 cm across in water at 5 cm/s, Re = 997, St = 0.209, 0.523 Hz,
a vortex from each side every 1.91 s and one every 0.96 s in all, the rows
7.74 cm along (3.87 rod widths) and 2.17 cm apart, passing at 4.05 cm/s, each
vortex 20.8 cm²/s; the onset at Re = 47, 2.36 mm/s in water, 12.57 cm/s in oil;
the oil at 5 cm/s, Re = 18.7, two eddies 0.84 rod widths long; the eddies from
Re = 6.29, 0.93 at 20, 2.75 at the onset; Roshko's lines, 0.116 at the onset,
0.182 at 150, 0.203 at 300, 0.212 at 10,000, a pair every 4.78 widths at 1000;
twice the stream, a little more than twice the rate; the oil at 20 cm/s, 1.52 Hz;
Kármán's ratio 0.281 and his street's speed; the drawing's vortices and their
count; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import vortex_figures, vortex_street

pytestmark = pytest.mark.unit

PAGE = vortex_street.Rod()
OIL = vortex_street.Rod(liquid="oil")


def _street(rod: vortex_street.Rod) -> vortex_street.Street:
    found = vortex_street.street(rod)
    assert found is not None
    return found


def test_water_runs_at_1_00_mm2_s_and_the_oil_at_53_5_fifty_three_times_as_much():
    water = vortex_street.viscosity_m2_s("water")
    oil = vortex_street.viscosity_m2_s("oil")
    assert f"{water * 1e6:.2f}" == "1.00" and f"{oil * 1e6:.1f}" == "53.5"
    assert f"{oil / water:.0f}" == "53"
    assert vortex_street.LIQUIDS == ("water", "oil")
    assert (PAGE.diameter_m, PAGE.speed_m_s, PAGE.liquid) == (0.02, 0.05, "water")


def test_the_page_s_rod_sheds_at_0_523_hz_a_vortex_from_each_side_every_1_91_s():
    f = vortex_figures(PAGE)
    assert f"{f.reynolds:.0f}" == "997" and f.regime == "irregular"
    street = _street(PAGE)
    assert f"{street.strouhal:.3f}" == "0.209"
    assert f"{street.frequency_hz:.3f}" == "0.523"
    assert f"{street.period_s:.2f}" == "1.91" and f"{street.period_s / 2:.2f}" == "0.96"
    assert street.frequency_hz == pytest.approx(street.strouhal * 0.05 / 0.02, rel=1e-15)


def test_the_rows_stand_7_74_cm_along_and_2_17_cm_apart_and_pass_at_4_05_cm_s():
    street = _street(PAGE)
    assert f"{street.wavelength_m * 100:.2f}" == "7.74" and f"{street.wavelength_m / 0.02:.2f}" == "3.87"
    assert f"{street.width_m * 100:.2f}" == "2.17"
    assert f"{street.speed_m_s * 100:.2f}" == "4.05" and f"{street.lag_m_s * 100:.2f}" == "0.95"
    # A row's vortices pass a point at the shedding's rate.
    assert street.speed_m_s / street.wavelength_m == pytest.approx(street.frequency_hz, rel=1e-14)
    assert f"{street.circulation_m2_s * 1e4:.1f}" == "20.8"


def test_kármán_s_rows_stand_0_281_apart_where_the_street_falls_back_by_gamma_over_two_root_two_lambda():
    assert f"{vortex_street.KARMAN_RATIO:.3f}" == "0.281" and f"{vortex_street.KARMAN_RATIO:.4f}" == "0.2805"
    # cosh² kπ = 2, so tanh(πh/λ) = 1/√2.
    assert math.cosh(math.pi * vortex_street.KARMAN_RATIO) ** 2 == pytest.approx(2, rel=1e-14)
    street = _street(PAGE)
    assert street.width_m / street.wavelength_m == pytest.approx(vortex_street.KARMAN_RATIO, rel=1e-14)
    back = street.circulation_m2_s / (2 * street.wavelength_m) * math.tanh(math.pi * vortex_street.KARMAN_RATIO)
    assert back == pytest.approx(street.lag_m_s, rel=1e-14)
    assert street.circulation_m2_s / (street.wavelength_m * street.lag_m_s) == pytest.approx(2.83, abs=0.002)


def test_the_rod_sheds_from_re_47_on_at_2_36_mm_s_in_water_and_12_57_cm_s_in_oil():
    assert vortex_street.ONSET_RE == 47.0
    assert f"{vortex_street.onset_speed_m_s(0.02, 'water') * 1000:.2f}" == "2.36"
    assert f"{vortex_street.onset_speed_m_s(0.02, 'oil') * 100:.2f}" == "12.57"
    at = vortex_street.Rod(speed_m_s=vortex_street.onset_speed_m_s(0.02, "oil"), liquid="oil")
    assert vortex_street.street(at) is not None, "at the onset itself, a rounding short"
    below = vortex_street.Rod(speed_m_s=0.125, liquid="oil")
    assert vortex_street.street(below) is None and vortex_street.regime(vortex_street.reynolds(below)) == "eddies"
    assert vortex_street.sheds(47.0) and not vortex_street.sheds(46.99)


def test_in_oil_at_5_cm_s_two_eddies_0_84_rod_widths_long_stand_behind_the_rod():
    f = vortex_figures(OIL)
    assert f"{f.reynolds:.1f}" == "18.7" and f.regime == "eddies" and f.street is None
    assert f.eddy_length_d is not None and f"{f.eddy_length_d:.2f}" == "0.84"
    assert f"{f.eddy_length_d * 2:.2f}" == "1.68"


def test_the_eddies_grow_from_re_6_29_through_0_93_at_20_and_2_28_at_40_to_2_75_at_the_onset():
    assert vortex_street.eddy_length_d(6.0) == 0.0 and vortex_street.eddy_length_d(6.29) == 0.0
    assert vortex_street.regime(6.0) == "attached" and vortex_street.regime(6.5) == "eddies"
    assert f"{vortex_street.eddy_length_d(20.0):.2f}" == "0.93"
    assert vortex_street.eddy_length_d(40.0) == pytest.approx(2.28, rel=1e-14)
    assert f"{vortex_street.eddy_length_d(46.9999):.2f}" == "2.75"
    assert vortex_street.eddy_length_d(47.0) is None
    # A straight line: equal steps in Re, equal steps in length.
    steps = [vortex_street.eddy_length_d(re) for re in (10.0, 20.0, 30.0)]
    assert steps[2] - steps[1] == pytest.approx(steps[1] - steps[0], rel=1e-12)  # type: ignore[operator]


def test_roshko_s_lines_give_0_116_at_the_onset_0_182_at_150_0_203_at_300_and_0_212_at_10000():
    st = vortex_street.strouhal
    assert vortex_street.strouhal(46.0) is None
    assert f"{st(47.0):.3f}" == "0.116" and f"{st(150.0):.3f}" == "0.182"
    assert f"{st(300.0):.3f}" == "0.203" and f"{st(10_000.0):.3f}" == "0.212"
    assert st(100.0) == pytest.approx(0.212 * (1 - 21.2 / 100), rel=1e-15)
    assert st(1000.0) == pytest.approx(0.212 * (1 - 12.7 / 1000), rel=1e-15)
    # Joined straight between the ranges, meeting both lines.
    assert st(149.999999) == pytest.approx(st(150.0), abs=1e-8)  # type: ignore[arg-type]
    assert st(299.999999) == pytest.approx(st(300.0), abs=1e-8)  # type: ignore[arg-type]
    assert st(225.0) == pytest.approx((st(150.0) + st(300.0)) / 2, rel=1e-14)  # type: ignore[operator]
    assert [vortex_street.regime(re) for re in (100.0, 200.0, 400.0)] == ["stable", "transition", "irregular"]
    # A pair of vortices each time the water has gone 4.78 rod widths, at Re 1000.
    assert f"{1 / st(1000.0):.2f}" == "4.78"  # type: ignore[operator]


def test_the_formula_most_quoted_starts_at_250_and_stands_7_8_percent_under_roshko_s_at_the_start():
    assert vortex_street.quoted_strouhal(249.0) is None
    re = vortex_street.reynolds(PAGE)
    quoted = vortex_street.quoted_strouhal(re)
    assert quoted is not None and f"{quoted:.3f}" == "0.194"
    assert f"{1 - quoted / vortex_street.strouhal(re):.1%}" == "7.3%"  # type: ignore[operator]
    assert f"{vortex_street.strouhal(re) / quoted - 1:.1%}" == "7.8%"  # type: ignore[operator]


def test_twice_the_stream_sheds_a_little_more_than_twice_as_often():
    slow = _street(PAGE).frequency_hz
    fast = _street(vortex_street.Rod(speed_m_s=0.1)).frequency_hz
    assert 2 < fast / slow < 2.02
    thick = _street(vortex_street.Rod(diameter_m=0.04, speed_m_s=0.05)).frequency_hz
    assert 0.5 < thick / slow < 0.51


def test_in_oil_at_20_cm_s_the_rod_sheds_1_52_times_a_second_in_roshko_s_stable_range():
    rod = vortex_street.Rod(speed_m_s=0.2, liquid="oil")
    f = vortex_figures(rod)
    assert f"{f.reynolds:.1f}" == "74.8" and f.regime == "stable"
    assert f.street is not None and f"{f.street.frequency_hz:.2f}" == "1.52"


def test_the_page_s_widest_rod_in_its_fastest_water_stays_below_10000():
    rod = vortex_street.Rod(diameter_m=0.05, speed_m_s=0.2)
    assert f"{vortex_street.reynolds(rod):.0f}" == "9966"
    assert f"{vortex_street.strouhal(vortex_street.reynolds(rod)):.4f}" == "0.2117"


def test_the_vortices_leave_by_turns_and_travel_a_spacing_a_period():
    re = vortex_street.reynolds(PAGE)
    spacing = vortex_street.STREET_SPEED / vortex_street.strouhal(re)  # type: ignore[operator]
    at0 = vortex_street.vortices(re, 0.0, 14.0)
    assert at0[0] == (1.5, pytest.approx(vortex_street.KARMAN_RATIO * spacing / 2, rel=1e-15), -1)
    assert [v[2] for v in at0] == [-1, 1] * (len(at0) // 2) + [-1] * (len(at0) % 2)
    xs = [v[0] for v in at0]
    assert all(b - a == pytest.approx(spacing / 2, rel=1e-12) for a, b in itertools.pairwise(xs))
    assert all(1.5 <= x <= 14.0 for x in xs)
    # Half a period on, every vortex has gone half a spacing, and a new one leaves below.
    half = vortex_street.vortices(re, 0.5, 14.0)
    assert half[0] == (1.5, pytest.approx(-at0[0][1], rel=1e-15), 1)
    assert half[1][0] == pytest.approx(at0[0][0] + spacing / 2, rel=1e-15)
    assert vortex_street.vortices(30.0, 3.0, 14.0) == ()


def test_the_count_takes_the_side_above_at_whole_periods_and_below_half_a_period_later():
    assert vortex_street.shed(0.0, 2.6) == (2, 3)
    assert vortex_street.shed(0.4, 0.6) == (0, 1)
    assert vortex_street.shed(1.0, 1.0) == (0, 0)
    assert vortex_street.shed(0.0, 10.0) == (10, 10)


def test_the_engine_refuses_what_no_tank_can_be():
    with pytest.raises(ValueError, match="1 mm to 10 cm"):
        vortex_street.Rod(diameter_m=0.2)
    with pytest.raises(ValueError, match="1 mm/s to 1 m/s"):
        vortex_street.Rod(speed_m_s=0.0)
    with pytest.raises(ValueError, match="one of water, oil"):
        vortex_street.Rod(liquid="honey")
    with pytest.raises(ValueError, match="at most 10000"):
        vortex_street.Rod(diameter_m=0.1, speed_m_s=0.5)
    with pytest.raises(ValueError, match="more than naught"):
        vortex_street.strouhal(0.0)
    with pytest.raises(ValueError, match="more than naught"):
        vortex_street.regime(20_000.0)
    with pytest.raises(ValueError, match="1 mm to 10 cm"):
        vortex_street.onset_speed_m_s(0.5, "water")
    with pytest.raises(ValueError, match="from naught on"):
        vortex_street.vortices(100.0, -1.0, 14.0)
    with pytest.raises(ValueError, match=r"1\.5 to 1000"):
        vortex_street.vortices(100.0, 1.0, 1.0)
    with pytest.raises(ValueError, match="only grows"):
        vortex_street.shed(2.0, 1.0)


def test_the_six_checks_hold():
    found = results("vortex")
    assert [r.key for r in found] == ["onset", "eddies", "stable", "question", "spread", "circulation"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("vortex")}
    assert f"{found['onset'].expected:.3f}" == "12.568"
    assert found["eddies"].expected == 0.93 and f"{found['eddies'].measured:.3f}" == "0.927"
    assert f"{found['eddies'].deviation:.1%}" == "0.3%"
    assert f"{found['stable'].expected:.4f}" == "1.5183" and f"{found['stable'].measured:.4f}" == "1.5191"
    assert f"{found['question'].expected:.4f}" == "0.5232" and f"{found['question'].measured:.4f}" == "0.5232"
    assert f"{found['spread'].expected:.4f}" == "0.1941" and f"{found['spread'].measured:.4f}" == "0.2093"
    assert f"{found['spread'].deviation:.1%}" == "7.8%"
    assert f"{found['circulation'].expected:.2f}" == "20.78" and f"{found['circulation'].measured:.2f}" == "20.80"
    assert f"{math.tanh(0.281 * math.pi):.5f}" == "0.70781" and f"{1 / math.sqrt(2):.5f}" == "0.70711"
    assert f"{0.212 * 21.2:.3f}" == "4.494" and f"{0.212 * 12.7:.3f}" == "2.692"
    assert found["question"].setting == {"liquid": "water", "diameter_m": 0.02, "speed_m_s": 0.05}
    assert found["stable"].setting["liquid"] == "oil" and found["stable"].setting["speed_m_s"] == 0.2
