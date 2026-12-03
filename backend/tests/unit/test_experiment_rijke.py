"""The hot-air organ's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: Rijke's tube
and the page's choices, the tone with its end corrections and its rise with
the room's temperature, the standing wave, Rayleigh's integral and its place
of greatest drive, the drive against the exact root of the mode fed by a
lagging heat, the chimney's draft and the heater's power, where the tube
sounds and where it never does, the drawn swing's growth and decay. The
checks' figures are held to their words.
"""

from __future__ import annotations

import cmath
import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import rijke as rijke_checks
from staunlabor.domain.experiments import rijke

pytestmark = pytest.mark.unit

TUBE = rijke.Tube()


def _cm(x_m: float) -> float:
    return round(x_m * 100, 1)


def test_the_page_s_tube_is_rijke_s_80_cm_long_and_3_5_cm_across_in_a_room_at_20_degrees():
    assert (TUBE.length_m, TUBE.diameter_m, TUBE.air_c, TUBE.losses_per_s) == (0.8, 0.035, 20.0, 10.0)
    assert (rijke.SOUND_0C_M_S, rijke.KELVIN, rijke.GAMMA, rijke.GAS_J_KG_K) == (331.3, 273.15, 1.4, 287.05)
    assert pytest.approx(1004.675, rel=1e-12) == rijke.HEAT_J_KG_K
    assert (rijke.ATMOSPHERE_PA, rijke.G, rijke.DISCHARGE, rijke.END) == (101325.0, 9.81, 0.65, 0.6133)
    assert (rijke.LIGHTHILL, rijke.WIRE_M, rijke.KING) == (0.2, 0.0005, 0.5)
    assert (rijke.LEAST_K, rijke.MOST_K, rijke.HIGHEST, rijke.HUSH) == (20.0, 800.0, 0.75, 1e-3)
    # The page starts with the grid three quarters up, 60 cm, warming the air by 500 K.
    assert (rijke.START_GRID_M, rijke.START_K) == (0.6, 500.0)
    assert pytest.approx(rijke.HIGHEST * TUBE.length_m, rel=1e-15) == rijke.START_GRID_M


def test_the_tube_sounds_at_208_9_hz_its_end_corrections_of_1_07_cm_lowering_it_2_6_per_cent():
    assert round(rijke.sound_m_s(20.0), 1) == 343.2
    assert round(rijke.end_m(TUBE) * 100, 2) == 1.07
    assert round(rijke.acoustic_m(TUBE) * 100, 2) == 82.15
    assert round(rijke.tone_hz(TUBE), 1) == 208.9
    bare = rijke.sound_m_s(20.0) / (2 * TUBE.length_m)
    assert round(bare, 1) == 214.5
    assert round((1 - rijke.tone_hz(TUBE) / bare) * 100, 1) == 2.6
    # A tube twice as long sounds about an octave lower.
    long = replace(TUBE, length_m=1.6)
    assert rijke.tone_hz(long) / rijke.tone_hz(TUBE) == pytest.approx(0.5, abs=0.01)


def test_the_tone_rises_with_the_square_root_of_the_absolute_temperature_7_1_per_cent_from_0_to_40_degrees():
    cold, warm = rijke.tone_hz(replace(TUBE, air_c=0.0)), rijke.tone_hz(replace(TUBE, air_c=40.0))
    assert (round(cold, 1), round(warm, 1)) == (201.7, 215.9)
    assert round((warm / cold - 1) * 100, 1) == 7.1
    for a, b in itertools.combinations((-30.0, -5.0, 0.0, 20.0, 37.0, 50.0), 2):
        ratio = rijke.tone_hz(replace(TUBE, air_c=b)) / rijke.tone_hz(replace(TUBE, air_c=a))
        assert ratio == pytest.approx(math.sqrt((273.15 + b) / (273.15 + a)), rel=1e-13)


def test_the_standing_wave_swings_the_pressure_in_the_middle_and_the_air_at_the_ends():
    middle = TUBE.length_m / 2
    assert rijke.pressure_share(TUBE, middle) == pytest.approx(1.0, abs=1e-15)
    assert rijke.motion_share(TUBE, middle) == pytest.approx(0.0, abs=1e-15)
    # At the open ends the pressure swings only a little, nothing a node's Δ beyond them.
    assert 0 < rijke.pressure_share(TUBE, 0.0) < 0.05
    assert rijke.motion_share(TUBE, 0.0) > 0.99
    # The air below the middle swings against the air above it.
    assert rijke.motion_share(TUBE, 0.2) > 0 > rijke.motion_share(TUBE, 0.6)
    # The half wave solves p'' + (ω/c)² p = 0, by differences.
    k = 2 * math.pi * rijke.tone_hz(TUBE) / rijke.sound_m_s(TUBE.air_c)
    h = 1e-4
    for x in (0.05, 0.2, 0.33, 0.55):
        second = (
            rijke.pressure_share(TUBE, x + h) - 2 * rijke.pressure_share(TUBE, x) + rijke.pressure_share(TUBE, x - h)
        ) / h**2
        assert second == pytest.approx(-(k**2) * rijke.pressure_share(TUBE, x), rel=1e-5)


def test_rayleigh_s_integral_is_greatest_5_4_mm_below_the_quarter_nought_at_the_middle_negative_above():
    """The cycle's average of the pressure times a heat that follows the air's
    swing ``τ`` late, summed at 3600 instants, is ``(1/4)·sin(2k(x + Δ))·sin(ωτ)``:
    the place's share, :func:`rijke.rayleigh`, times the lag's."""
    lag = 0.3
    steps = 3600
    for x in (0.0, 0.1, 0.2, 0.4, 0.5, 0.6):
        p, u = rijke.pressure_share(TUBE, x), rijke.motion_share(TUBE, x)
        # p' = p·cos ωt; the air's speed, upwards, u' = −u·sin ωt; the heat follows it late.
        total = sum(
            p * math.cos(2 * math.pi * j / steps) * -u * math.sin(2 * math.pi * j / steps - lag) for j in range(steps)
        )
        assert total / steps == pytest.approx(rijke.rayleigh(TUBE, x) * math.sin(lag) / 4, abs=1e-15)
    peak = 0.2 - rijke.end_m(TUBE) / 2
    assert rijke.rayleigh(TUBE, peak) == pytest.approx(1.0, abs=1e-15)
    assert round((0.2 - peak) * 1000, 1) == 5.4
    assert _cm(peak) == 19.5
    assert rijke.rayleigh(TUBE, TUBE.length_m / 2) == pytest.approx(0.0, abs=1e-15)
    assert all(rijke.rayleigh(TUBE, x) < 0 for x in (0.41, 0.5, 0.6))


def test_the_drive_is_the_first_order_growth_of_the_mode_fed_by_the_lagging_heat():
    """``s² + ω² + K·e^(−sτ) = 0``, ``K = (γ − 1)·(1/2)·P·k·sin(2k(x + Δ))/(S·L′·ū·ρ₀)``,
    solved by Newton from ``iω``: its real part is the drive, to a part in a
    thousand where the heat swings the tone by under a quarter."""
    for x, warming in ((0.2, 500.0), (0.1, 300.0), (0.05, 800.0), (0.6, 500.0)):
        omega = 2 * math.pi * rijke.tone_hz(TUBE)
        k = math.pi / rijke.acoustic_m(TUBE)
        rho = rijke.ATMOSPHERE_PA / (rijke.GAS_J_KG_K * (rijke.KELVIN + TUBE.air_c))
        area = math.pi * (TUBE.diameter_m / 2) ** 2
        speed = rijke.draft_m_s(TUBE, x, warming)
        tau = rijke.LIGHTHILL * rijke.WIRE_M / speed
        power = rijke.power_w(TUBE, x, warming)
        big_k = (rijke.GAMMA - 1) * rijke.KING * power * k * math.sin(2 * k * (x + rijke.end_m(TUBE)))
        big_k /= area * rijke.acoustic_m(TUBE) * speed * rho
        s = 1j * omega
        for _ in range(60):
            s -= (s * s + omega**2 + big_k * cmath.exp(-s * tau)) / (2 * s - tau * big_k * cmath.exp(-s * tau))
        assert s.real == pytest.approx(rijke.drive_per_s(TUBE, x, warming), rel=8e-3)
        if abs(x - 0.2) < 1e-12:
            assert s.real == pytest.approx(rijke.drive_per_s(TUBE, x, warming), rel=1e-3)
        # The heat's part in step with the air shifts the tone, which the page
        # leaves out: 13 % up with the grid at 20 cm, 15 % down at 60 cm.
        if (x, warming) == (0.2, 500.0):
            assert round(s.imag / omega - 1, 2) == 0.13
        if (x, warming) == (0.6, 500.0):
            assert round(1 - s.imag / omega, 2) == 0.15


def test_the_draft_is_a_chimney_s_and_the_heater_warms_the_air_it_draws_about_rijke_s_kilowatt_at_20_cm():
    for x, warming in ((0.0, 20.0), (0.2, 500.0), (0.6, 800.0)):
        rise = warming / (rijke.KELVIN + 20.0 + warming)
        hand = 0.65 * math.sqrt(2 * 9.81 * (0.8 - x) * rise)
        assert rijke.draft_m_s(TUBE, x, warming) == pytest.approx(hand, rel=1e-14)
        rho = 101325.0 / (287.05 * 293.15)
        area = math.pi * 0.0175**2
        assert rijke.power_w(TUBE, x, warming) == pytest.approx(rho * 1004.675 * area * hand * warming, rel=1e-12)
    assert round(rijke.draft_m_s(TUBE, 0.2, 500.0), 2) == 1.77
    assert round(rijke.power_w(TUBE, 0.2, 500.0)) == 1030
    # A lower grid draws more air through it and needs more power for the same warmth.
    assert round(rijke.power_w(TUBE, 0.0, 500.0)) == 1190
    assert round(rijke.power_w(TUBE, 0.6, 500.0)) == 595
    assert rijke.draft_m_s(TUBE, 0.2, 0.0) == 0.0 == rijke.power_w(TUBE, 0.2, 0.0)


def test_the_heat_lags_the_air_by_a_few_degrees_and_never_by_a_right_angle():
    assert round(math.degrees(rijke.lag_rad(TUBE, 0.2, 500.0)), 1) == 4.2
    assert rijke.lag_rad(TUBE, 0.2, 0.0) == math.inf
    worst = 0.0
    for length, diameter, air in itertools.product((0.5, 0.8, 3.0), (0.01, 0.1, 0.15), (-30.0, 50.0)):
        if diameter > length / 5:
            continue
        tube = rijke.Tube(length_m=length, diameter_m=diameter, air_c=air)
        for x, warming in itertools.product((0.0, rijke.HIGHEST * length), (rijke.LEAST_K, rijke.MOST_K)):
            worst = max(worst, rijke.lag_rad(tube, x, warming))
    assert math.degrees(worst) < 60


def test_warming_the_air_by_500_k_the_tube_sounds_from_11_3_to_30_cm_best_at_20_9_and_grows_tenfold_in_0_72_s():
    lo, hi = rijke.zone_m(TUBE, 500.0)
    assert (_cm(lo), _cm(hi)) == (11.3, 30.0)
    assert rijke.growth_per_s(TUBE, lo, 500.0) == pytest.approx(0.0, abs=1e-9)
    assert rijke.growth_per_s(TUBE, hi, 500.0) == pytest.approx(0.0, abs=1e-9)
    assert _cm(rijke.best_m(TUBE, 500.0)) == 20.9
    assert round((rijke.best_m(TUBE, 500.0) / 0.2 - 1) * 100, 1) == 4.5
    shown = rijke.figures(TUBE, 0.2, 500.0)
    assert round(shown.growth_per_s, 1) == 3.2
    assert round(shown.drive_per_s, 1) == 13.2
    assert round(shown.tenfold_s, 2) == 0.72
    assert round(shown.lag_deg, 1) == 4.2
    # The best place is the drive's top, read at every tenth of a millimetre.
    dense = max((j / 1e4 for j in range(4001)), key=lambda x: rijke.drive_per_s(TUBE, x, 500.0))
    assert rijke.best_m(TUBE, 500.0) == pytest.approx(dense, abs=1e-4)
    # The best place hardly moves with the warmth: the draft's lag sets it.
    for warming in (100.0, 353.0, 800.0):
        assert _cm(rijke.best_m(TUBE, warming)) == 20.9


def test_at_20_cm_it_takes_353_k_and_678_w_and_the_hottest_grid_sounds_from_6_8_to_33_9_cm():
    onset = rijke.onset_k(TUBE, 0.2)
    assert round(onset) == 353
    assert round(rijke.power_w(TUBE, 0.2, onset)) == 678
    assert rijke.growth_per_s(TUBE, 0.2, onset) == pytest.approx(0.0, abs=1e-9)
    assert rijke.figures(TUBE, 0.2, 500.0).onset_w == pytest.approx(rijke.power_w(TUBE, 0.2, onset), rel=1e-14)
    lo, hi = rijke.zone_m(TUBE, 800.0)
    assert (_cm(lo), _cm(hi)) == (6.8, 33.9)
    # Just warm enough, only near the best place; too cool, nowhere.
    assert rijke.zone_m(TUBE, 300.0) is None
    assert rijke.onset_k(TUBE, rijke.best_m(TUBE, 500.0)) < onset
    # A tube with low losses sounds from the least warming at its best place.
    easy = replace(TUBE, losses_per_s=1.0)
    assert rijke.onset_k(easy, 0.2) == rijke.LEAST_K


def test_the_upper_half_never_sounds_the_middle_has_no_drive_and_at_60_cm_the_swing_dies_at_32_8_per_second():
    for x, warming in itertools.product((0.4001, 0.45, 0.5, 0.55, 0.6), (20.0, 200.0, 500.0, 800.0)):
        assert rijke.drive_per_s(TUBE, x, warming) < 0
        assert rijke.growth_per_s(TUBE, x, warming) < 0
    assert rijke.onset_k(TUBE, 0.6) is None
    assert rijke.drive_per_s(TUBE, 0.4, 500.0) == pytest.approx(0.0, abs=1e-14)
    assert rijke.growth_per_s(TUBE, 0.4, 500.0) == pytest.approx(-10.0, abs=1e-12)
    start = rijke.figures(TUBE, rijke.START_GRID_M, rijke.START_K)
    assert round(-start.growth_per_s, 1) == 32.8
    assert start.tenfold_s is None and start.onset_k is None and start.onset_w is None
    # Even with hardly any losses no grid above the middle sounds.
    easy = replace(TUBE, losses_per_s=1.0)
    assert all(rijke.growth_per_s(easy, x, 800.0) < 0 for x in (0.41, 0.5, 0.6))


def test_with_the_grid_cold_nothing_drives_the_tube_and_nothing_sounds():
    cold = rijke.figures(TUBE, 0.2, 0.0)
    assert cold.drive_per_s == 0.0 and cold.growth_per_s == -10.0
    assert cold.zone_m is None and cold.best_m is None and cold.tenfold_s is None
    assert cold.lag_deg == 0.0 and cold.draft_m_s == 0.0 and cold.power_w == 0.0
    assert cold.onset_k == pytest.approx(353.16, abs=0.01)


def test_the_drawn_swing_grows_at_the_growth_rate_is_held_full_and_dies_at_it():
    # From the hush, a small swing grows as e^(gt).
    assert rijke.swell(0.0, 3.0, 0.5) == pytest.approx(1e-3 * math.exp(1.5), rel=1e-4)
    # Held at full size, it stays there; growing, it never passes it.
    assert rijke.swell(1.0, 5.0, 10.0) == 1.0
    assert rijke.swell(0.5, 50.0, 100.0) == pytest.approx(1.0, abs=1e-15)
    # Silent, it dies as e^(gt), down to the hush and no further.
    assert rijke.swell(0.8, -10.0, 0.1) == pytest.approx(0.8 * math.exp(-1.0), rel=1e-14)
    assert rijke.swell(0.8, -10.0, 100.0) == rijke.HUSH
    # A frame of any length: one step of 0.6 s is sixty of 10 ms.
    for growth in (3.18, -32.8):
        a = 0.01
        for _ in range(60):
            a = rijke.swell(a, growth, 0.01)
        assert a == pytest.approx(rijke.swell(0.01, growth, 0.6), rel=1e-12)
    # The closed form solves ȧ = g·a·(1 − a²), by differences.
    a, g, h = 0.3, 4.0, 1e-6
    rate = (rijke.swell(a, g, h) - a) / h
    assert rate == pytest.approx(g * a * (1 - a * a), rel=1e-5)


def test_the_engine_refuses_what_is_no_organ_tube():
    with pytest.raises(ValueError, match=r"0\.5 to 3 m"):
        rijke.Tube(length_m=0.4)
    with pytest.raises(ValueError, match="1 to 15 cm"):
        rijke.Tube(diameter_m=0.2)
    with pytest.raises(ValueError, match="five times"):
        rijke.Tube(length_m=0.5, diameter_m=0.11)
    with pytest.raises(ValueError, match="between -30 and 50"):
        rijke.Tube(air_c=60.0)
    with pytest.raises(ValueError, match="1 to 100 per second"):
        rijke.Tube(losses_per_s=0.5)
    with pytest.raises(ValueError, match="lower three quarters"):
        rijke.drive_per_s(TUBE, 0.61, 500.0)
    with pytest.raises(ValueError, match="lower three quarters"):
        rijke.onset_k(TUBE, -0.01)
    with pytest.raises(ValueError, match="cold or warms"):
        rijke.drive_per_s(TUBE, 0.2, 10.0)
    with pytest.raises(ValueError, match="cold or warms"):
        rijke.zone_m(TUBE, 900.0)
    with pytest.raises(ValueError, match="grid cold"):
        rijke.best_m(TUBE, 0.0)
    with pytest.raises(ValueError, match="absolute zero"):
        rijke.sound_m_s(-300.0)
    with pytest.raises(ValueError, match="share of its full size"):
        rijke.swell(1.5, 1.0, 0.1)
    with pytest.raises(ValueError, match="forwards"):
        rijke.swell(0.5, 1.0, -0.1)


def test_the_six_checks_hold():
    found = results("rijke")
    assert [r.key for r in found] == ["tone", "warm", "middle", "quarter", "upper", "rijke"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rijke")}
    assert f"{found['tone'].expected:.2f}" == "208.89"
    assert f"{found['tone'].measured:.2f}" == "208.90"
    assert round(found["tone"].deviation * 1e5, 1) == 4.3
    assert f"{found['warm'].expected:.4f}" == "1.0707"
    assert abs(found["middle"].measured) < 1e-14
    assert f"{found['quarter'].measured:.1f}" == "20.9"
    assert round(found["quarter"].deviation * 100, 1) == 4.5
    assert found["quarter"].tolerance == 0.05
    assert found["upper"].measured == 0.0
    # The upper half read at 60 places and 40 warmings; the end corrections move
    # the best place 5.4 mm down, the draft's lag 1.4 cm up from there.
    assert (rijke_checks._UPPER_PLACES, rijke_checks._UPPER_WARMINGS) == (60, 40)
    assert round((rijke.best_m(TUBE, 500.0) - (0.2 - rijke.end_m(TUBE) / 2)) * 100, 1) == 1.4
    assert f"{rijke.sound_m_s(20.0):.3f}" == "343.215"
    assert found["rijke"].measured == 1.0 and found["rijke"].derived
    assert found["rijke"].setting == {"x_m": 0.2, "warming_k": 488, "air_c": 20.0}
    # Rijke's 1 kW at his gauze warms the air by 488 K, and the tube grows at 2.9 per second.
    assert round(rijke.growth_per_s(TUBE, 0.2, 487.5), 1) == 2.9
    assert round(rijke.power_w(TUBE, 0.2, 487.5)) == 1000
