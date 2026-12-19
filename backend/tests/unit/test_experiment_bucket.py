"""The bucket radio's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the pin's tip
3 mm across, the bucket's bottom 24 cm, 80 times as wide and 6400 times the
area; at 440 Hz the pin's swing under a thousandth of a millimetre, its
ka = 0.012 and r = 3.7·10⁻⁵, the bottom's ka = 0.97 and r = 0.40 in a wall,
0.36 open, 9800 times the pin's, 63 million times the power; the pin alone at
−17.7 dB, the open bucket at 60.3 dB, 78.0 dB more; the path of 35.2 cm, open
and closed equally loud at 294 Hz, the open one 8.7 dB under the closed at
100 Hz and 14.6 dB at 50 Hz; deep down 76.1, 57.0 and 52.0 dB for the bucket,
the jar and the cup, twice as wide 12.0 dB; the half of the piston 11 % under
Aarts' pipe at ka = 1 and 3 dB under a beaming face; Bessel's integral against
the series; the short circuit against two monopoles summed over the sphere;
the free disc's limit; the refusals; and the checks' figures held to their
words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import bucket_figures, bucket_radio

pytestmark = pytest.mark.unit

PAGE = bucket_radio.Radio()
AT = bucket_radio.START_HZ


def _j1_series(x: float) -> float:
    return sum((-1) ** m / (math.factorial(m) * math.factorial(m + 1)) * (x / 2) ** (2 * m + 1) for m in range(40))


def test_the_page_s_bucket_is_80_times_as_wide_as_the_pin_s_tip_6400_times_its_area():
    assert PAGE.pin_d_m == 0.003 and PAGE.bottom_d_m == 0.24 and PAGE.depth_m == 0.25 and not PAGE.lid
    assert PAGE.speed_m_s == 0.002 and AT == 440.0
    assert bucket_radio.START_VESSEL == "bucket" and bucket_radio.START_ON is False
    assert bucket_radio.vessel("bucket") == PAGE
    assert bucket_radio.vessel("cup") == bucket_radio.Radio(bottom_d_m=0.06, depth_m=0.09)
    assert bucket_radio.vessel("jar") == bucket_radio.Radio(bottom_d_m=0.08, depth_m=0.12)
    f = bucket_figures(PAGE, AT)
    assert f.area_ratio == pytest.approx(6400.0, rel=1e-12)
    assert PAGE.bottom_d_m / PAGE.pin_d_m == pytest.approx(80.0, rel=1e-12)


def test_at_440_hz_the_pin_swings_less_than_a_thousandth_of_a_millimetre():
    f = bucket_figures(PAGE, AT)
    assert f.swing_m < 1e-6
    assert f"{f.swing_m * 1e6:.2f}" == "0.72"


def test_the_pin_s_tip_hardly_radiates_the_bucket_s_bottom_nearly_as_well_as_it_can():
    f = bucket_figures(PAGE, AT)
    assert f"{f.ka_pin:.3f}" == "0.012" and f"{f.ka_bottom:.2f}" == "0.97"
    assert f"{f.pin_resistance:.1e}" == "3.7e-05"
    assert f"{f.wall_resistance:.2f}" == "0.40" and f"{f.vessel_resistance:.2f}" == "0.36"
    ratio = f.vessel_resistance / f.pin_resistance
    assert f"{ratio:.0f}" == "9791" and round(ratio, -2) == 9800
    # Times the area, the power: 63 million times, 78.0 dB.
    assert f"{ratio * f.area_ratio / 1e6:.0f}" == "63"
    assert f.vessel_power_w / f.pin_power_w == pytest.approx(ratio * f.area_ratio, rel=1e-12)


def test_the_pin_alone_is_minus_17_7_db_at_1_m_the_open_bucket_60_3_db_78_0_db_more():
    f = bucket_figures(PAGE, AT)
    assert f"{f.pin_db:.1f}" == "-17.7" and f.pin_db < 0
    assert f"{f.vessel_db:.1f}" == "60.3" and f.vessel_db == f.open_db
    assert f"{f.gain_db:.1f}" == "78.0"
    assert f"{f.closed_db:.1f}" == "57.7"
    assert f"{10 ** (f.gain_db / 10) / 1e6:.0f}" == "63"
    # The pin alone even at 10 kHz is 9.4 dB.
    assert f"{bucket_figures(PAGE, 10_000.0).pin_db:.1f}" == "9.4"


def test_the_level_is_the_power_over_1_pw_spread_over_a_sphere_of_1_m():
    for power in (1e-12, 2.5e-7, 1.0):
        assert bucket_radio.level_db(power) == pytest.approx(10 * math.log10(power / 1e-12) - 10.992098640220963)
    assert bucket_radio.level_db(0.0) == -math.inf
    # Π = ½ρcSU²r, by hand for the bucket.
    f = bucket_figures(PAGE, AT)
    by_hand = 0.5 * 1.2041 * 343.0 * math.pi * 0.12**2 * 0.002**2 * f.vessel_resistance
    assert f.vessel_power_w == pytest.approx(by_hand, rel=1e-14)


def test_a_piston_in_a_wall_goes_from_half_ka_squared_to_one():
    for ka in (1e-4, 1e-3, 0.01, 0.1):
        assert bucket_radio.wall_resistance(ka) == pytest.approx(ka * ka / 2, rel=ka * ka / 5)
    for ka in (30.0, 100.0, 1000.0):
        # The ripple's amplitude, π^(−1/2)·(ka)^(−3/2) (Aarts 2026, arXiv:2610.20371).
        assert abs(bucket_radio.wall_resistance(ka) - 1) <= 1.05 / math.sqrt(math.pi) * ka**-1.5
    # The overshoot near ka ≈ 2.5: highest where J₂(2ka) = 0, at 2.568, 1.132.
    peak = max((bucket_radio.wall_resistance(k / 1000), k / 1000) for k in range(2000, 3200))
    assert f"{peak[1]:.2f}" == "2.57" and f"{peak[0]:.3f}" == "1.132"


def test_bessel_s_integral_is_his_series_and_the_series_meets_it_at_ka_1():
    for x in (0.0, 0.5, 1.0, 2.0, 3.8317, 5.0, 8.0):
        assert bucket_radio.bessel_j1(x) == pytest.approx(_j1_series(x), abs=1e-14)
    # Tabulated values (Abramowitz & Stegun 9.1): J₁(1), J₁(2), J₁(10), and the first zero.
    assert bucket_radio.bessel_j1(1.0) == pytest.approx(0.4400505857, abs=1e-10)
    assert bucket_radio.bessel_j1(2.0) == pytest.approx(0.5767248078, abs=1e-10)
    assert bucket_radio.bessel_j1(10.0) == pytest.approx(0.0434727462, abs=1e-10)
    assert abs(bucket_radio.bessel_j1(3.831705970207512)) < 1e-14
    assert bucket_radio.bessel_j1(-2.0) == pytest.approx(-bucket_radio.bessel_j1(2.0), abs=1e-15)
    # Far out, the asymptotic form √(2/(πx))·cos(x − 3π/4) to its first correction.
    for x in (500.0, 2000.0):
        lead = math.sqrt(2 / (math.pi * x)) * math.cos(x - 3 * math.pi / 4)
        assert bucket_radio.bessel_j1(x) == pytest.approx(lead, abs=1 / x**1.5)
    # The series below ka = 1 and the integral above meet there.
    below = bucket_radio.wall_resistance(1 - 1e-12)
    assert below == pytest.approx(bucket_radio.wall_resistance(1.0), abs=1e-11)
    assert bucket_radio.wall_resistance(1.0) == pytest.approx(1 - _j1_series(2.0), abs=1e-15)


def test_in_the_open_a_closed_face_has_half_the_piston_s_11_percent_under_aarts_pipe_at_ka_1():
    closed = bucket_radio.Radio(lid=True)
    at_one = bucket_radio.C_M_S / (2 * math.pi * 0.12)
    f = bucket_figures(closed, at_one)
    assert f.ka_bottom == pytest.approx(1.0, rel=1e-14)
    assert f.vessel_resistance == pytest.approx(f.wall_resistance / 2, rel=1e-15)
    assert f"{1 - f.vessel_resistance / 0.238:.2f}" == "0.11"
    # Far up a face beams ahead and every radiator's resistance tends to 1: the half is 3 dB under.
    far = bucket_figures(closed, 20_000.0)
    assert f"{10 * math.log10(far.vessel_resistance):.1f}" == "-3.0"
    # The pin's tip: half the piston's, the pipe's ¼·(ka)².
    g = bucket_figures(PAGE, AT)
    assert g.pin_resistance == pytest.approx(g.ka_pin**2 / 4, rel=g.ka_pin**2 / 5)


def test_two_opposite_monopoles_are_the_short_circuit_summed_over_the_sphere():
    """``|1 − e^(i·kd·cos θ)|²`` averaged over the sphere by the midpoint rule, over one alone."""
    rings = 4000
    for kd in (0.01, 0.3, 1.0, 2.836, 10.0):
        step = math.pi / rings
        summed = sum(
            (2 - 2 * math.cos(kd * math.cos((j + 0.5) * step))) * math.sin((j + 0.5) * step) * step
            for j in range(rings)
        )
        assert 2 * bucket_radio.short_circuit(kd) == pytest.approx(summed / 2, rel=1e-6)
    # The series below kd = 0.1 meets the closed form there.
    assert bucket_radio.short_circuit(0.1 - 1e-12) == pytest.approx(1 - math.sin(0.1) / 0.1, rel=1e-10)
    assert bucket_radio.short_circuit(0.0) == 0.0


def test_the_open_bucket_s_path_is_35_2_cm_as_loud_as_closed_at_294_hz_and_quieter_below():
    assert f"{bucket_radio.path_m(PAGE) * 100:.1f}" == "35.2"
    x = bucket_radio.half_x()
    assert math.sin(x) / x == pytest.approx(0.5, abs=1e-15) and f"{x:.4f}" == "1.8955"
    f = bucket_figures(PAGE, AT)
    assert f"{f.corner_hz:.0f}" == "294"
    at_corner = bucket_figures(PAGE, f.corner_hz)
    assert at_corner.open_db == pytest.approx(at_corner.closed_db, abs=1e-9)
    hundred, fifty = bucket_figures(PAGE, 100.0), bucket_figures(PAGE, 50.0)
    assert f"{hundred.open_db - hundred.closed_db:.1f}" == "-8.7"
    assert f"{fifty.open_db - fifty.closed_db:.1f}" == "-14.6"
    # Above the corner the open one is the louder, its back's sound added.
    assert f.open_db > f.closed_db
    # The lid's own figures are the closed vessel's.
    assert bucket_figures(bucket_radio.Radio(lid=True), AT).vessel_db == f.closed_db


def test_a_plate_with_no_depth_is_mellow_and_kaerkkaeinens_free_disc():
    plate = bucket_radio.Radio(bottom_d_m=0.04, depth_m=0.0)
    for hz in (20.0, 50.0, 100.0):
        f = bucket_figures(plate, hz)
        disc = 16 / (27 * math.pi**2) * f.ka_bottom**4
        assert f.vessel_resistance == pytest.approx(disc, rel=f.ka_bottom**2)
    assert pytest.approx(0.848826363156775, rel=1e-15) == bucket_radio.EDGE


def test_deep_down_the_lid_on_the_gain_is_the_fourth_power_of_the_widths():
    gains = {name: bucket_figures(bucket_radio.vessel(name), 50.0).low_gain_db for name in ("cup", "jar", "bucket")}
    assert {k: f"{v:.1f}" for k, v in gains.items()} == {"cup": "52.0", "jar": "57.0", "bucket": "76.1"}
    assert f"{40 * math.log10(2):.1f}" == "12.0"
    for name in ("cup", "jar", "bucket"):
        closed = bucket_radio.Radio(
            bottom_d_m=bucket_radio.vessel(name).bottom_d_m, depth_m=bucket_radio.vessel(name).depth_m, lid=True
        )
        f = bucket_figures(closed, 20.0)
        assert f.gain_db == pytest.approx(f.low_gain_db, abs=0.01)
        assert f.gain_db < f.low_gain_db


def test_the_engine_refuses_what_no_exhibit_can_be():
    with pytest.raises(ValueError, match="1 to 10 mm"):
        bucket_radio.Radio(pin_d_m=0.02)
    with pytest.raises(ValueError, match="from the pin's tip to 60 cm"):
        bucket_radio.Radio(bottom_d_m=0.002)
    with pytest.raises(ValueError, match="from the pin's tip to 60 cm"):
        bucket_radio.Radio(bottom_d_m=math.nan)
    with pytest.raises(ValueError, match="naught to 60 cm deep"):
        bucket_radio.Radio(depth_m=-0.01)
    with pytest.raises(ValueError, match="on or off"):
        bucket_radio.Radio(lid=1)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match=r"0\.01 mm/s to 10 cm/s"):
        bucket_radio.Radio(speed_m_s=0.2)
    with pytest.raises(ValueError, match="20 Hz to 20000 Hz"):
        bucket_figures(PAGE, 19.0)
    with pytest.raises(ValueError, match="no vessel"):
        bucket_radio.vessel("barrel")
    with pytest.raises(ValueError, match="up to 10"):
        bucket_radio.bessel_j1(math.inf)
    with pytest.raises(ValueError, match="more than naught"):
        bucket_radio.wall_resistance(0.0)
    with pytest.raises(ValueError, match="naught or more"):
        bucket_radio.short_circuit(-1.0)
    with pytest.raises(ValueError, match="wider than naught"):
        bucket_radio.power_w(0.0, 1.0, 1.0)
    with pytest.raises(ValueError, match="resistance is naught or more"):
        bucket_radio.power_w(0.1, 1.0, -1.0)
    with pytest.raises(ValueError, match="power is naught or more"):
        bucket_radio.level_db(-1.0)


def test_the_six_checks_hold():
    found = results("bucket")
    assert [r.key for r in found] == ["pin", "ka_one", "closed_face", "free_disc", "two_sources", "low_gain"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("bucket")}
    assert f"{found['pin'].expected:.2f}" == "-17.70"
    omega, area = 2 * math.pi * 440, math.pi * 0.0015**2
    power = (omega * 1.2041 * area * 0.002) ** 2 / (8 * math.pi * 1.2041 * 343)
    assert f"{power:.2e}" == "2.13e-13" and f"{area * 1e6:.2f}" == "7.07"
    assert f"{10 * math.log10(power / 1e-12):.2f}" == "-6.71" and f"{10 * math.log10(4 * math.pi):.2f}" == "10.99"
    assert f"{found['ka_one'].expected:.7f}" == "0.4232752" and f"{_j1_series(2.0):.7f}" == "0.5767248"
    assert f"{found['ka_one'].setting['hz']:.1f}" == "454.9"
    assert f"{found['closed_face'].measured:.4f}" == "0.2116" and f"{found['ka_one'].measured / 2:.4f}" == "0.2116"
    assert f"{found['closed_face'].deviation:.2f}" == "0.11" and f"{found['closed_face'].tolerance:.2f}" == "0.33"
    assert f"{found['free_disc'].expected:.2e}" == "6.76e-09"
    ka = 2 * math.pi * 50 / 343 * 0.02
    assert f"{ka:.5f}" == "0.01832" and f"{ka * ka:.1e}" == "3.4e-04"
    assert f"{found['two_sources'].expected:.2f}" == "-8.68"
    path = 0.25 + 8 * 0.12 / (3 * math.pi)
    kd = 2 * math.pi * 100 / 343 * path
    assert f"{kd:.4f}" == "0.6445" and f"{path * 100:.1f}" == "35.2"
    assert f"{2 * (1 - math.sin(kd) / kd):.4f}" == "0.1356"
    assert f"{found['low_gain'].expected:.2f}" == "76.12"
    ka_bottom = 2 * math.pi * 50 / 343 * 0.12
    assert f"{ka_bottom:.2f}" == "0.11" and f"{100 * ka_bottom**2 / 6:.1f}" == "0.2"
    assert f"{-10 * math.log10(1 - ka_bottom**2 / 6):.3f}" == "0.009"
    for r in found.values():
        assert r.setting["speed_m_s"] == 0.002 and r.setting["bottom_d_m"] in (0.24, 0.04)
