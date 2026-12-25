"""The storm that cuts the power (the page ``solarstorm``): the figures its texts state, the field against the ground in
layers that the model leaves out, the line's current from short to endless, and the 90 seconds of March 1989."""

import cmath
import dataclasses
import math

import pytest

from staunlabor.domain.checks.solarstorm import CASES
from staunlabor.domain.experiments import geomagnetic_storm as engine
from staunlabor.domain.experiments import solarstorm_figures

pytestmark = pytest.mark.unit

PAGE = engine.Storm()
#: The cables bundled into one conductor, by kV (University of Utah, ECE 3600, the table the resistances are from).
CABLES = {230: 1, 345: 2, 500: 3, 765: 4}
#: Without power on 13 March 1989 (Wikipedia, "Geomagnetic storm").
PEOPLE = 6_000_000
#: Hydro-Québec's load back at noon: hours after the collapse, its share, MW, and the MW lost (ORNL-6665, p. 1 and its log).
BACK_H, BACK, BACK_MW, LOST_MW = 9, 0.83, 17_500, 21_500


def at(**changes):
    return solarstorm_figures(dataclasses.replace(PAGE, **changes))


def test_the_page_starts_with_1_3_volts_a_kilometre_and_155_amperes():
    f = at()
    assert dataclasses.astuple(PAGE) == (100.0, 5.0, 10_000.0, 300.0, 765)
    assert f"{f.field_v_km:.2f}" == "1.29"
    assert f"{f.rate_nt_min:.0f}" == "126"
    # Near the 1.0 to 1.2 V/km that gave the measured distortion in a simulation of part of the grid (ORNL-6665, p. 42).
    assert 1.0 < f.field_v_km < 1.3
    assert f"{f.voltage_v:.0f}" == "387"
    assert f"{f.loop_ohm:.1f}" == "2.5"
    assert f"{f.current_a:.0f}" == "155"
    assert f"{f.phase_a:.0f}" == "52"
    assert f.saturates and f"{f.saturation_km:.0f}" == "57"
    # "Three times" the 17 A.
    assert f"{f.phase_a / engine.SATURATION_A:.1f}" == "3.0"


def test_the_swing_is_a_seven_hundredth_of_the_earth_s_field_at_the_poles():
    # 70,000 nT (ORNL-6665, p. 4).
    assert 70_000 / PAGE.swing_nt == 700


def test_a_hundred_times_better_ground_gives_a_tenth_of_the_field_and_no_line_is_long_enough():
    f = at(ground_ohm_m=100.0)
    assert f.field_v_km == pytest.approx(at().field_v_km / 10)
    assert f.saturation_km is None and not f.saturates
    assert f"{f.endless_a:.1f}" == "9.9"
    assert at(ground_ohm_m=100.0, length_km=1000.0).phase_a < f.endless_a < engine.SATURATION_A


def test_a_swing_in_a_quarter_of_the_time_doubles_the_field():
    assert at(period_min=2.5).field_v_km == pytest.approx(2 * at(period_min=10.0).field_v_km)


def test_ten_times_the_length_gives_8_times_the_current_from_10_to_100_km_but_3_from_100_to_1000():
    amps = [at(length_km=km).current_a for km in (10.0, 100.0, 1000.0)]
    assert f"{amps[1] / amps[0]:.1f}" == "7.6"
    assert f"{amps[2] / amps[1]:.1f}" == "3.0"
    # Never more than an endless line's, of which half is there at 277 km.
    f = at()
    assert f"{f.endless_a:.0f}" == "99"
    assert f"{f.half_km:.0f}" == "277"
    assert amps[2] / 3 < f.endless_a


def test_a_230_kv_line_lets_a_third_as_much_through():
    f = at(line_kv=230)
    assert f"{f.current_a:.0f}" == "58"
    assert f"{at().current_a / f.current_a:.1f}" == "2.7"
    assert [round(at(line_kv=kv).half_km) for kv in engine.LINES] == [65, 97, 124, 277]


def test_a_bundle_of_four_cables_not_a_thicker_one_makes_the_765_kv_line_the_better_way():
    ohm = {kv: engine.LINES[kv] * CABLES[kv] for kv in (230, 765)}
    assert ohm[230] == pytest.approx(ohm[765], rel=0.06)
    assert all((cables > 1) == (kv >= 345) for kv, cables in CABLES.items())


def test_at_the_saturation_length_each_conductor_has_17_amperes():
    for kv in engine.LINES:
        f = at(line_kv=kv, swing_nt=300.0)
        assert f.saturation_km is not None
        there = at(line_kv=kv, swing_nt=300.0, length_km=f.saturation_km)
        assert there.phase_a == pytest.approx(17.0)


def test_the_current_is_an_eighth_of_a_swing_ahead_of_the_magnetic_field():
    top = at().current_a
    assert engine.moment(PAGE, 0.125) == pytest.approx((100 * math.sqrt(0.5), top))
    assert engine.moment(PAGE, 0.25) == pytest.approx((100.0, top * math.sqrt(0.5)))
    assert engine.moment(PAGE, 0.375)[1] == pytest.approx(0.0, abs=1e-9)
    assert engine.moment(PAGE, 0.625)[1] == pytest.approx(-top)


def layered_field(layers, period_s, tesla):
    """The field over ground in layers, V/km: the plane wave's impedance from the lowest layer up (TPL-007-4's Table 4)."""
    omega, below = 2 * math.pi / period_s, None
    for thick, ohm_m in reversed(layers):
        k = cmath.sqrt(1j * omega * engine.MU0 / ohm_m)
        own = 1j * omega * engine.MU0 / k
        if below is None:
            below = own
        else:
            turn = cmath.tanh(k * thick)
            below = own * (below + own * turn) / (own + below * turn)
    return abs(below) / engine.MU0 * tesla * 1000


def test_quebec_s_layered_ground_would_give_a_quarter_of_the_field():
    quebec = [(15e3, 20_000.0), (10e3, 200.0), (125e3, 1000.0), (200e3, 100.0), (None, 3.0)]
    even = layered_field([(1e5, 10_000.0), (None, 10_000.0)], 300, 100e-9)
    assert even == pytest.approx(at().field_v_km)
    layered = layered_field(quebec, 300, 100e-9)
    assert f"{layered:.2f}" == "0.33"
    assert f"{at().field_v_km / layered:.1f}" == "3.9"
    # The model's swing reaches 870 km down, the upper layer of poor rock only 15.
    assert f"{at().depth_km:.0f}" == "872"


def test_in_1989_the_seven_compensators_went_within_a_minute_and_the_lines_within_70_seconds():
    trips = at().trips_s
    assert trips[0][0] == 0 and trips[2][1] == 59
    assert 67 < trips[3][0] < trips[3][1] < 70
    # After the last compensator the grid fell in less than 30 s (ORNL-6665, p. 35): less than 90 in all.
    assert trips[2][1] + 30 < 90


def test_six_million_were_without_power_and_after_nine_hours_83_percent_of_the_load_was_back():
    assert (PEOPLE, BACK_H, f"{BACK:.0%}") == (6_000_000, 9, "83%")
    # The source's own megawatts say so within its rounding.
    share = BACK_MW / LOST_MW
    assert share == pytest.approx(BACK, abs=0.02)


def test_the_fastest_clouds_need_15_to_18_hours():
    # NOAA's figures: 15 hours for 1 AU are 2770 km/s, within its "near 3000"; at 250 km/s it takes a week.
    au_km = 149_597_870.7
    assert 2700 < au_km / (15 * 3600) < 3000
    assert 6.5 < au_km / 250 / 86_400 < 7.5


@pytest.mark.parametrize(
    ("changes", "says"),
    [
        ({"line_kv": 110}, "230, 345, 500 or 765"),
        ({"swing_nt": 5.0}, "magnetic swing"),
        ({"swing_nt": math.nan}, "magnetic swing"),
        ({"period_min": 1.0}, "minutes for a swing"),
        ({"ground_ohm_m": 30_000.0}, "of ground"),
        ({"length_km": 1001.0}, "km of line"),
    ],
)
def test_no_storm_or_line_is_like_this(changes, says):
    with pytest.raises(ValueError, match=says):
        dataclasses.replace(PAGE, **changes)


def test_the_checks_hold_and_give_the_figures_their_words_state():
    found = {c.key: (c.expected(), c.measured(), c.tolerance) for c in CASES}
    for expected, measured, tolerance in found.values():
        assert measured == pytest.approx(expected, rel=tolerance)
    assert f"{found['two_grounds'][1]:.2f}" == "14.14"
    assert f"{CASES[0].setting['swing_nt']:.0f}" == "490"
    assert f"{found['in_time'][0]:.4f}" == "1.2910"
    assert f"{found['depth'][0]:.0f}" == "871"
    assert f"{found['two_stations'][0]:.1f}" == "82.4"
    assert f"{found['severe'][0]:.0f}" == "60"
    assert (f"{CASES[4].setting['swing_nt']:.0f}", f"{CASES[4].setting['length_km']:.1f}") == ("465", "14.7")
    assert f"{found['halfway'][0]:.1f}" == "49.7"
