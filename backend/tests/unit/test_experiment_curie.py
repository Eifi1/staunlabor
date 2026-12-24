"""The wheel turned by heat's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: nickel's
627 K (353.85 °C) and gadolinium's 293.2 K, 0.61 and 7.55 Bohr magnetons, the
full magnetisations 517 and 2118 kA/m; Kishore et al.'s ring, 23.75 mm round
its middle, 4.5 mm², 0.5 mm, 5.3 g; the heater's 1.86 s and the air's 93 s for
gadolinium, 19.8 and 198 s for nickel; the rim cold at 227 kA/m, in the water
44 kA/m; 2.56 mN·m at rest; 29.5 turns a minute, the rim back at the magnet at
35.5 °C and out of the water at 35.8 °C, 4.6 μN·m, 14.3 μW of 0.196 W, 0.0073 %
against Carnot's 6.4 %; the metal's 6.0 J/kg a turn; a cooler and a warmer
room (40.8 and 18.7 a minute), a weaker and a stronger magnet (13.6 and 65.6); nickel at 700 °C (45.4 a minute, its rim
at 303 to 305 °C, 4.04 mN·m at rest), creeping at 580 °C and below, slowed at
900 °C; Kishore's 22 to 40 °C (3.73 J/kg, 2.0 J/kg for the rim, 5.75 %); the
mean field's exponent; the torque as the loop's area; the refusals; and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import curie_figures, curie_wheel

pytestmark = pytest.mark.unit

PAGE = curie_wheel.Wheel()
NICKEL = curie_wheel.Wheel(material="nickel", heat_c=700.0)
GD = curie_wheel.MATERIALS["gadolinium"]
NI = curie_wheel.MATERIALS["nickel"]


def per_minute(omega: float) -> float:
    return omega * 60 / (2 * math.pi)


def test_the_metals_and_kishore_s_ring():
    assert NI.curie_k == 627.0 and f"{NI.curie_k - curie_wheel.KELVIN:.2f}" == "353.85"
    assert GD.curie_k == 293.2 and NI.moment_mu_b == 0.61 and GD.moment_mu_b == 7.55
    assert NI.spin_j == 0.5 and GD.spin_j == 3.5
    assert f"{curie_wheel.full_a_m(NI) / 1000:.0f}" == "517" and f"{curie_wheel.full_a_m(GD) / 1000:.0f}" == "2118"
    assert f"{curie_wheel.RADIUS_M * 1000:.2f}" == "23.75"
    assert f"{curie_wheel.SECTION_M2 * 1e6:.1f}" == "4.5" and f"{curie_wheel.DEPTH_M * 1000:.1f}" == "0.5"
    mass = GD.density_kg_m3 * curie_wheel.SECTION_M2 * curie_wheel.RIM_M
    assert f"{mass * 1000:.1f}" == "5.3"
    # The page's assumptions: the field's width, the heater's 10 mm, the drag,
    # air's, a flame's and water's heat transfer coefficients.
    assert curie_wheel.FIELD_WIDTH_M == 0.005 and curie_wheel.HEATER_M == 0.010
    assert curie_wheel.DRAG_N_M_S == 1.5e-6 and curie_wheel.AIR_W_M2_K == 10.0
    assert NI.heater_w_m2_k == 100.0 and GD.heater_w_m2_k == 500.0
    page, nickel = curie_figures(PAGE), curie_figures(NICKEL)
    assert f"{page.heater_s:.2f}" == "1.86" and f"{page.air_s:.0f}" == "93"
    assert f"{nickel.heater_s:.1f}" == "19.8" and f"{nickel.air_s:.0f}" == "198"


def test_the_mean_field_falls_to_naught_at_the_curie_point_as_a_square_root():
    # No field: magnetised below 627 K, not at or above it.
    assert curie_wheel.share(NI, 626.0, 0.0, 0.0) > 0.05 and curie_wheel.share(NI, 627.0 * 1.001, 0.0, 0.0) < 1e-12
    # The mean field's exponent: m ∝ (T_c − T)^½ close below the Curie point.
    near = [curie_wheel.share(NI, 627.0 * (1 - e), 0.0, 0.0) for e in (1e-3, 1e-4)]
    assert math.log(near[0] / near[1]) / math.log(10) == pytest.approx(0.5, abs=5e-4)
    # Cold nickel is all but fully magnetised; gadolinium at 20 °C, just under its point, hardly.
    assert f"{curie_wheel.share(NI, 293.15, 0.0, 0.0):.3f}" == "0.969"
    assert curie_wheel.share(GD, 293.15, 0.0, 0.0) < 0.02
    # The field holds some magnetisation above the Curie point: gadolinium is a strong paramagnet there.
    assert curie_wheel.share(GD, 313.15, 0.22, 0.0) > 0.02


def test_the_rim_is_a_soft_magnet_magnetised_by_the_field_until_the_mean_field_caps_it():
    # Cold nickel in 0.22 T: just what the field needs, B/(μ₀N), short of its own 0.97.
    cold = curie_wheel.magnetisation_a_m(NI, 20.0, 0.22)
    assert cold == pytest.approx(0.22 / (curie_wheel.MU0 * curie_wheel.DEMAG), rel=1e-12)
    assert f"{cold / 1000:.0f}" == "350" and curie_wheel.DEMAG == 0.5
    assert cold == curie_wheel.magnetisation_a_m(NI, 200.0, 0.22)
    # So the rim is no less pulled at 200 °C than at 20 °C; at 250 °C the mean field caps it.
    assert curie_wheel.magnetisation_a_m(NI, 250.0, 0.22) < cold
    # Gadolinium's rim at 20 °C and in the water at 40 °C.
    assert f"{curie_wheel.magnetisation_a_m(GD, 20.0, 0.22) / 1000:.0f}" == "227"
    assert f"{curie_wheel.magnetisation_a_m(GD, 40.0, 0.22) / 1000:.0f}" == "44"


def test_a_rim_of_one_temperature_feels_no_torque():
    for wheel in (curie_wheel.Wheel(heat_c=20.0), curie_wheel.Wheel(material="nickel", heat_c=40.0, room_c=40.0)):
        assert curie_wheel.torque_n_m(wheel, 0.0) == 0.0
        assert curie_wheel.torque_n_m(wheel, 1.0) == 0.0
        assert curie_wheel.steady_omega(wheel) == 0.0


def test_the_page_s_wheel_pulls_2_56_mn_m_at_rest_and_turns_29_5_times_a_minute():
    f = curie_figures(PAGE)
    assert f"{f.rest_n_m * 1000:.2f}" == "2.56"
    assert f"{per_minute(f.omega):.1f}" == "29.5" and f"{f.omega:.2f}" == "3.09"
    assert f"{f.enters_c:.1f}" == "35.5" and f"{f.leaves_c:.1f}" == "35.8"
    # Warmed through, the rim swings by a third of a degree.
    assert f"{f.leaves_c - f.enters_c:.2f}" == "0.32"
    assert f"{f.torque_n_m * 1e6:.1f}" == "4.6"
    # Where it turns the torque meets the drag; a little faster the drag wins, a little slower the torque.
    assert f.torque_n_m == pytest.approx(curie_wheel.DRAG_N_M_S * f.omega, rel=1e-6)
    assert curie_wheel.torque_n_m(PAGE, 1.1 * f.omega) < curie_wheel.DRAG_N_M_S * 1.1 * f.omega
    assert curie_wheel.torque_n_m(PAGE, 0.9 * f.omega) > curie_wheel.DRAG_N_M_S * 0.9 * f.omega


def test_turning_steadily_the_rim_is_heated_and_cooled_by_newton_s_law():
    f = curie_figures(PAGE)
    state = curie_wheel.loop(PAGE, f.omega)
    speed = f.omega * curie_wheel.RADIUS_M
    heated = PAGE.heat_c + (state.enters_c - PAGE.heat_c) * math.exp(-curie_wheel.HEATER_M / (speed * f.heater_s))
    assert heated == pytest.approx(state.leaves_c, rel=1e-12)
    rest = curie_wheel.RIM_M - curie_wheel.HEATER_M
    cooled = PAGE.room_c + (state.leaves_c - PAGE.room_c) * math.exp(-rest / (speed * f.air_s))
    assert cooled == pytest.approx(state.enters_c, rel=1e-12)
    # The profile: the heater's end hottest, coolest where the rim comes back to the heater.
    temps = [curie_wheel.profile_c(PAGE, state, s / 1000) for s in range(-70, 75, 5)]
    assert max(temps) == pytest.approx(state.leaves_c, abs=0.01) and min(temps) >= state.enters_c - 1e-9
    # At rest the stretch over the water is at its temperature, the rest at the room's.
    still = curie_wheel.loop(PAGE, 0.0)
    assert curie_wheel.profile_c(PAGE, still, 0.005) == 40.0 and curie_wheel.profile_c(PAGE, still, -0.005) == 20.0


def test_as_an_engine_it_gives_14_3_microwatts_of_0_196_watts_far_below_carnot():
    f = curie_figures(PAGE)
    assert f"{f.power_w * 1e6:.1f}" == "14.3" and f"{f.heat_w:.3f}" == "0.196"
    assert f"{100 * f.efficiency:.4f}" == "0.0073" and f"{100 * f.carnot:.1f}" == "6.4"
    assert f.efficiency < f.carnot / 100
    assert f"{f.cycle_j_kg:.1f}" == "6.0"


def test_the_torque_is_the_rim_s_volume_over_two_pi_times_the_loop_s_area():
    # τ = A·R·∮ M dB = V/(2π)·∮ M dB: at rest the loop is the cold isotherm up to
    # B_0, the warm one down to B(L), the cold one down to naught.
    top = PAGE.field_t
    end = curie_wheel.field_t(PAGE, curie_wheel.HEATER_M)
    n = 2000
    h = (top - end) / n
    area = 0.0
    for i in range(n + 1):
        b = end + i * h
        weight = 1 if i in (0, n) else (4 if i % 2 else 2)
        area += weight * (curie_wheel.magnetisation_a_m(GD, 20.0, b) - curie_wheel.magnetisation_a_m(GD, 40.0, b))
    area *= h / 3
    volume = curie_wheel.SECTION_M2 * curie_wheel.RIM_M
    assert curie_wheel.torque_n_m(PAGE, 0.0) == pytest.approx(volume / (2 * math.pi) * area, rel=1e-6)


def test_a_cooler_room_and_a_stronger_magnet_turn_it_faster():
    assert f"{per_minute(curie_figures(curie_wheel.Wheel(room_c=10.0)).omega):.1f}" == "40.8"
    assert f"{per_minute(curie_figures(curie_wheel.Wheel(room_c=30.0)).omega):.1f}" == "18.7"
    assert f"{per_minute(curie_figures(curie_wheel.Wheel(field_t=0.5)).omega):.1f}" == "65.6"
    assert f"{per_minute(curie_figures(curie_wheel.Wheel(field_t=0.1)).omega):.1f}" == "13.6"


def test_nickel_needs_a_hot_flame_and_slows_once_its_whole_rim_passes_the_curie_point():
    f = curie_figures(NICKEL)
    assert f"{per_minute(f.omega):.1f}" == "45.4"
    assert f"{f.enters_c:.0f}" == "303" and f"{f.leaves_c:.0f}" == "305"
    assert f"{f.rest_n_m * 1000:.2f}" == "4.04"
    # At 600 °C it still runs; at 580 °C and 500 °C it creeps, a turn in minutes.
    assert f"{per_minute(curie_figures(curie_wheel.Wheel(material='nickel', heat_c=600.0)).omega):.1f}" == "11.4"
    for heat in (580.0, 500.0):
        creeping = curie_figures(curie_wheel.Wheel(material="nickel", heat_c=heat))
        assert 0 < per_minute(creeping.omega) < 0.5
    # At 900 °C the rim stays above its Curie point all the way round.
    hot = curie_figures(curie_wheel.Wheel(material="nickel", heat_c=900.0))
    assert f"{per_minute(hot.omega):.1f}" == "12.0"
    assert hot.enters_c > NI.curie_k - curie_wheel.KELVIN


def test_kishore_s_cycle_between_22_and_40_c():
    wheel = curie_wheel.Wheel(room_c=22.0)
    assert f"{curie_wheel.cycle_j_kg(wheel):.2f}" == "3.73"
    assert f"{curie_wheel.cycle_j_kg(wheel, curie_wheel.DEMAG):.1f}" == "2.0"
    assert f"{100 * curie_wheel.carnot(wheel):.2f}" == "5.75"


def test_the_refusals():
    with pytest.raises(ValueError, match="nickel or gadolinium"):
        curie_wheel.Wheel(material="iron")
    with pytest.raises(ValueError, match="−20 to 900 °C"):
        curie_wheel.Wheel(heat_c=math.nan)
    with pytest.raises(ValueError, match=r"0\.01 to 1 T"):
        curie_wheel.Wheel(field_t=2.0)
    with pytest.raises(ValueError, match="−20 to 40 °C"):
        curie_wheel.Wheel(room_c=50.0)
    with pytest.raises(ValueError, match="no colder than the room"):
        curie_wheel.Wheel(heat_c=10.0)
    with pytest.raises(ValueError, match="naught or more"):
        curie_wheel.loop(PAGE, -1.0)
    with pytest.raises(ValueError, match="above absolute zero"):
        curie_wheel.share(GD, 0.0, 0.2, 0.5)


def test_the_six_checks_hold():
    found = results("curie")
    assert [r.key for r in found] == ["exponent", "paramagnet", "work", "carnot", "torque", "cooling"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("curie")}
    assert f"{found['exponent'].measured:.4f}" == "0.4998" and f"{100 * found['exponent'].deviation:.1f}" == "2.0"
    assert f"{found['paramagnet'].measured:.2f}" == "8.56" and f"{100 * found['paramagnet'].deviation:.1f}" == "7.3"
    assert f"{found['work'].measured:.2f}" == "3.73" and f"{100 * found['work'].deviation:.1f}" == "6.5"
    assert f"{found['carnot'].measured:.2f}" == "5.75" and f"{100 * found['carnot'].deviation:.1f}" == "0.9"
    assert f"{found['torque'].expected * 1000:.2f}" == "2.56" and found["torque"].deviation < 1e-6
    assert f"{found['cooling'].expected:.2f}" == "35.48"
    assert found["work"].setting["room_c"] == 22.0 and found["exponent"].setting["material"] == "nickel"
