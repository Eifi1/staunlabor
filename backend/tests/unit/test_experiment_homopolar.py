"""The simplest motor's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the fresh AA
cell's 1.5 V and 0.15 Ω, the magnet's 0.3 Ω and its 1.3 T; the page's magnet,
15 mm across and 6 mm thick, 0.483 T in its middle, 118.5 µWb through its rim,
39 % more than an even field; 3.33 A at the start, the cell's terminal at
1.00 V; 62.8 µN·m of push against 28.7 µN·m of friction; 5620 turns a minute,
90 % of it in 2.34 s, 3138 a minute and 27.8 turns after one second; the
back-voltage of 11.1 mV, 0.74 % of the cell, the current down only to 3.30 A,
the air's 33.6 µN·m; 760,000 turns a minute where the back-voltage would eat
the cell; 4.96 W from the cell, 4.92 W of it heat (99.3 %), 1.64 W in the cell
itself, 36.7 mW for the push; a frame of 0.94 g; the ring of 1 mm (3870 a
minute), 3.1 mm (it no longer starts) and Härtel's 5 mm (32.6 against
46.8 µN·m); a worn cell above 0.69 Ω and one of 0.5 Ω (2480 a minute); a leg
pressing above 11.3 mN, and none (7535 a minute); magnets of 3 and 12 mm
(3546 and 7101 a minute); the contact at the magnet's top edge (69 %) and
twice as far out (42 %); the closed form against the equation it solves; the
push as the current times the flux over 2π whatever the wire's shape; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import homopolar_figures
from staunlabor.domain.experiments import homopolar_motor as h

pytestmark = pytest.mark.unit

PAGE = h.Motor()


def per_minute(omega: float) -> float:
    return omega * 60 / (2 * math.pi)


def test_the_cell_the_magnet_and_the_wire():
    assert h.CELL_V == 1.5 and h.CELL_OHM == 0.15 and h.MAGNET_OHM == 0.3 and h.REMANENCE_T == 1.3
    assert h.CELL_LENGTH_M == 0.0505 and h.CELL_RADIUS_M == 0.00725
    assert PAGE.diameter_m == 0.015 and PAGE.thickness_m == 0.006 and PAGE.ring_m == 0.0
    # The page's assumptions: wire 1 mm, legs 3 mm out, the pivot at 0.5 mm,
    # copper on steel, a wire's drag coefficient, a leg's 5 mN.
    assert h.WIRE_M == 0.001 and h.GAP_M == 0.003 and h.PIVOT_M == 0.0005
    assert h.FRICTION == 0.36 and h.DRAG == 1.2 and h.AIR_KG_M3 == 1.2041 and PAGE.press_n == 0.005
    f = homopolar_figures(PAGE)
    assert f"{f.mass_kg * 1000:.2f}" == "0.94"
    frame = h.frame(PAGE)
    assert f"{frame.arm_m * 1000:.0f}" == "67" and f"{frame.resistance_ohm * 1000:.1f}" == "0.7"
    assert f"{frame.half_width_m * 1000:.1f}" == "10.5"


def test_the_field_in_the_magnet_s_middle_and_the_flux_through_its_rim():
    f = homopolar_figures(PAGE)
    assert f"{f.centre_field_t:.3f}" == "0.483"
    assert f"{f.flux_wb * 1e6:.1f}" == "118.5" and f"{100 * (f.flux_over_even - 1):.0f}" == "39"
    # A tiny circle on the axis sees the middle's field.
    tiny = 7.5e-6
    assert h.flux_wb(PAGE, tiny, 0.0) / (math.pi * tiny**2) == pytest.approx(f.centre_field_t, rel=1e-6)
    # Touching at the magnet's top edge, or twice as far out, sweeps less of it.
    assert f"{100 * h.flux_wb(PAGE, 0.0075, 0.003) / f.flux_wb:.0f}" == "69"
    assert f"{100 * h.flux_wb(PAGE, 0.015, 0.0) / f.flux_wb:.0f}" == "42"


def test_the_flux_is_the_same_by_the_potential_and_by_the_field_summed():
    # A circle just inside and just outside the rim: the potential is continuous there.
    rim = h.flux_wb(PAGE, 0.0075, 0.0)
    assert h.flux_wb(PAGE, 0.0075 * (1 - 1e-9), 0.0) == pytest.approx(rim, rel=1e-8)
    assert h.flux_wb(PAGE, 0.0075 * (1 + 1e-9), 0.0) == pytest.approx(rim, rel=1e-8)
    # Far out, the magnet is a dipole: the flux through a wide circle in its
    # middle plane is what returns outside it, μ₀m/(2ρ), m = (B_r/μ₀)·πr²l.
    wide = 0.75
    dipole = h.REMANENCE_T * math.pi * 0.0075**2 * 0.006 / (2 * wide)
    assert h.flux_wb(PAGE, wide, 0.0) == pytest.approx(dipole, rel=1e-3)


def test_the_page_s_motor_starts_with_3_33_amperes_and_62_8_micronewton_metres():
    f = homopolar_figures(PAGE)
    assert f"{f.start_current_a:.2f}" == "3.33" and f"{f.terminal_v:.2f}" == "1.00"
    assert f"{f.start_push_n_m * 1e6:.1f}" == "62.8" and f"{f.friction_n_m * 1e6:.1f}" == "28.7"
    assert f.start_push_n_m == pytest.approx(f.start_current_a * f.flux_wb / (2 * math.pi), rel=1e-12)


def test_it_spins_up_to_5620_turns_a_minute_within_2_34_seconds():
    f = homopolar_figures(PAGE)
    assert f.runs and f"{per_minute(f.steady_rad_s):.0f}" == "5620" and f"{f.rise_s:.2f}" == "2.34"
    one = h.speed_rad_s(PAGE, 1.0)
    assert f"{per_minute(one):.0f}" == "3138" and f"{h.turned_rad(PAGE, 1.0) / (2 * math.pi):.1f}" == "27.8"
    # The link preview's moment, 1.5 s after closing.
    assert f"{per_minute(h.speed_rad_s(PAGE, 1.5)):.0f}" == "4145"
    # At the steady speed push and drag balance; 90 % of it at the rise time.
    drag = f.friction_n_m + h.air_n_m(PAGE, f.steady_rad_s)
    assert h.push_n_m(PAGE, f.steady_rad_s) == pytest.approx(drag, rel=1e-12)
    assert h.speed_rad_s(PAGE, f.rise_s) == pytest.approx(0.9 * f.steady_rad_s, rel=1e-12)
    assert h.speed_rad_s(PAGE, 0.0) == 0.0 and h.turned_rad(PAGE, 0.0) == 0.0


def test_the_closed_form_solves_the_equation_and_the_angle_is_its_integral():
    f = h.frame(PAGE)
    for t in (0.05, 0.4, 1.3, 4.0):
        w = h.speed_rad_s(PAGE, t)
        dt = 1e-6
        slope = (h.speed_rad_s(PAGE, t + dt) - h.speed_rad_s(PAGE, t - dt)) / (2 * dt)
        rate = (h.push_n_m(PAGE, w) - h.friction_n_m(PAGE) - h.air_n_m(PAGE, w)) / f.inertia_kg_m2
        assert slope == pytest.approx(rate, rel=1e-5)
        turned = (h.turned_rad(PAGE, t + dt) - h.turned_rad(PAGE, t - dt)) / (2 * dt)
        assert turned == pytest.approx(w, rel=1e-6)


def test_the_back_voltage_is_tiny_so_the_air_and_the_contacts_set_the_speed():
    f = homopolar_figures(PAGE)
    assert f"{f.back_emf_v * 1000:.1f}" == "11.1" and f"{100 * f.share:.2f}" == "0.74"
    assert f"{f.steady_current_a:.2f}" == "3.30" and f"{f.air_n_m * 1e6:.1f}" == "33.6"
    assert f"{per_minute(f.free_rad_s):,.0f}" == "759,535" and round(per_minute(f.free_rad_s), -4) == 760_000
    assert f.back_emf_v == pytest.approx(f.flux_wb * f.steady_rad_s / (2 * math.pi), rel=1e-12)


def test_almost_all_the_cell_s_power_is_heat():
    f = homopolar_figures(PAGE)
    assert f"{f.cell_w:.2f}" == "4.96" and f"{f.heat_w:.2f}" == "4.92" and f"{100 * f.heat_w / f.cell_w:.1f}" == "99.3"
    assert f"{f.steady_current_a**2 * PAGE.cell_ohm:.2f}" == "1.64" and f"{f.push_w * 1000:.1f}" == "36.7"
    assert f.cell_w == pytest.approx(f.heat_w + f.push_w, rel=1e-12)


def test_a_ring_round_the_magnet_weakens_the_push_until_it_no_longer_starts():
    one = homopolar_figures(replace(PAGE, ring_m=0.001))
    assert f"{per_minute(one.steady_rad_s):.0f}" == "3870"
    f = homopolar_figures(PAGE)
    assert f"{f.stopping_ring_m * 1000:.1f}" == "3.1"
    hartel = homopolar_figures(replace(PAGE, ring_m=0.005))
    assert not hartel.runs and hartel.rise_s is None and h.speed_rad_s(replace(PAGE, ring_m=0.005), 3.0) == 0.0
    assert f"{hartel.start_push_n_m * 1e6:.1f}" == "32.6" and f"{hartel.friction_n_m * 1e6:.1f}" == "46.8"
    assert h.turned_rad(replace(PAGE, ring_m=0.005), 3.0) == 0.0


def test_a_worn_cell_a_firm_press_and_the_magnet_s_thickness():
    assert f"{per_minute(homopolar_figures(replace(PAGE, cell_ohm=0.5)).steady_rad_s):.0f}" == "2480"
    k, f = h.push_constant(PAGE), homopolar_figures(PAGE)
    worn = k * h.CELL_V / f.friction_n_m - h.MAGNET_OHM - h.frame(PAGE).resistance_ohm
    assert f"{worn:.2f}" == "0.69"
    assert (
        homopolar_figures(replace(PAGE, cell_ohm=0.68)).runs and not homopolar_figures(replace(PAGE, cell_ohm=0.7)).runs
    )
    pivot = h.FRICTION * f.mass_kg * h.G * h.PIVOT_M
    firm = (f.start_push_n_m - pivot) / (2 * h.FRICTION * h.contact_m(PAGE))
    assert f"{firm * 1000:.1f}" == "11.3"
    assert not homopolar_figures(replace(PAGE, press_n=0.0114)).runs
    assert f"{per_minute(homopolar_figures(replace(PAGE, press_n=0.0)).steady_rad_s):.0f}" == "7535"
    thin, thick = (
        homopolar_figures(replace(PAGE, thickness_m=0.003)),
        homopolar_figures(replace(PAGE, thickness_m=0.012)),
    )
    assert f"{per_minute(thin.steady_rad_s):.0f}" == "3546" and f"{per_minute(thick.steady_rad_s):.0f}" == "7101"
    # With no ring a cell that cannot start it at all gives naught; a ring wider
    # than the search does not stop a magnet with no friction to beat.
    assert h.stopping_ring_m(replace(PAGE, cell_ohm=1.0)) == 0.0
    assert h.stopping_ring_m(replace(PAGE, press_n=0.0, thickness_m=0.04, diameter_m=0.03)) is None


def test_the_push_is_the_current_times_the_flux_whatever_the_wire_s_shape():
    # The Lorentz force summed along a frame of any shape from the axis to the
    # contact: here the page's frame and one bent wider, by the field of the
    # magnet as the potential's curl, along a path of small steps.
    def bz(rho: float, z: float) -> float:
        d = 1e-7
        return (h.flux_wb(PAGE, rho + d, z) - h.flux_wb(PAGE, rho - d, z)) / (2 * math.pi * rho * 2 * d)

    def b_rho(rho: float, z: float) -> float:
        d = 1e-7
        return -(h.flux_wb(PAGE, rho, z + d) - h.flux_wb(PAGE, rho, z - d)) / (2 * math.pi * rho * 2 * d)

    def torque_per_ampere(path: list[tuple[float, float]]) -> float:
        total = 0.0
        for (r0, z0), (r1, z1) in itertools.pairwise(path):
            rm, zm = (r0 + r1) / 2, (z0 + z1) / 2
            total += rm * ((z1 - z0) * b_rho(rm, zm) - (r1 - r0) * bz(rm, zm))
        return total

    def frame_path(out: float, steps: int = 4000) -> list[tuple[float, float]]:
        top = 0.003 + h.CELL_LENGTH_M
        corners = [(1e-5, top), (out, top), (out, 0.0), (0.0075 + 1e-6, 0.0)]
        points: list[tuple[float, float]] = []
        for (a0, b0), (a1, b1) in itertools.pairwise(corners):
            points += [(a0 + (a1 - a0) * i / steps, b0 + (b1 - b0) * i / steps) for i in range(steps)]
        return [*points, corners[-1]]

    expected = h.flux_wb(PAGE, 0.0075, 0.0) / (2 * math.pi)
    for out in (0.0105, 0.02):
        assert abs(torque_per_ampere(frame_path(out))) == pytest.approx(expected, rel=2e-3)


def test_the_refusals():
    with pytest.raises(ValueError, match="5 to 30 mm across"):
        h.Motor(diameter_m=0.04)
    with pytest.raises(ValueError, match="1 to 40 mm thick"):
        h.Motor(thickness_m=math.nan)
    with pytest.raises(ValueError, match="naught to 10 mm"):
        h.Motor(ring_m=-0.001)
    with pytest.raises(ValueError, match="naught to 50 mN"):
        h.Motor(press_n=0.1)
    with pytest.raises(ValueError, match=r"0\.05 to 5 Ω"):
        h.Motor(cell_ohm=0.0)
    with pytest.raises(ValueError, match="radius above naught"):
        h.flux_wb(PAGE, 0.0, 0.0)
    with pytest.raises(ValueError, match="naught or more"):
        h.current_a(PAGE, -1.0)
    with pytest.raises(ValueError, match="a time is naught or more"):
        h.speed_rad_s(PAGE, -1.0)
    with pytest.raises(ValueError, match="other than naught"):
        h.cel(0.0, 1.0, 1.0, 1.0)
    with pytest.raises(ValueError, match="p above naught"):
        h.cel(0.5, 0.0, 1.0, 1.0)


def test_the_six_checks_hold():
    found = results("homopolar")
    assert [r.key for r in found] == ["axis", "current", "long_magnet", "flux", "air", "spin_up"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("homopolar")}
    assert f"{found['axis'].expected:.4f}" == "0.4828"
    assert f"{found['current'].expected:.3f}" == "3.328"
    assert f"{found['long_magnet'].expected * 1e6:.2f}" == "13.51"
    assert f"{homopolar_figures(h.Motor(diameter_m=0.005, thickness_m=0.04)).start_current_a:.3f}" == "3.326"
    assert f"{found['long_magnet'].measured * 1e6:.2f}" == "13.41"
    assert f"{100 * found['long_magnet'].deviation:.2f}" == "0.76"
    assert f"{found['flux'].expected * 1e4:.4f}" == "1.1849" and f"{found['flux'].deviation:.1e}" == "1.1e-07"
    assert f"{found['air'].expected * 1e6:.1f}" == "26.6"
    assert f"{5000 * 2 * math.pi / 60 * h.frame(PAGE).half_width_m:.2f}" == "5.50"
    assert found["spin_up"].deviation < 1e-13 and f"{found['axis'].deviation:.0e}" == "3e-07"
    assert f"{found['spin_up'].expected:.1f}" == "328.6"
    assert found["long_magnet"].setting["diameter_m"] == 0.005 and found["long_magnet"].setting["thickness_m"] == 0.04
