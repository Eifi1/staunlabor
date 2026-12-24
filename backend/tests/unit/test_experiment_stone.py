"""The stone on a film of water: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
column of 8 tonnes on a foot of 0.5 m radius, 3.70 m tall, 78.5 kN, 1000 kg·m²;
the pocket's 1.76 bar, 3.56 bar to lift it first, a bar on average; 20 L/min
keeping a film of 0.132 mm, the pump's 58.8 W; the drag of 0.686 N·m per rad/s,
the turning's 24.3 minutes, 56 minutes to a tenth; the hand's 100 N for 5 s,
0.250 rad/s, 2.38 turns a minute, a turn in 25.2 s, 12.5 cm/s at the rim, held
back by 0.34 N, 57.9 turns to come; ten minutes on, 0.165 rad/s; stone on stone
18.6 kN·m, 37.1 kN at the rim, more than a hundred thousand times the film's;
twice the weight, a film of 0.105 mm, 3.53 bar, 38.6 minutes; three times the
flow, 0.190 mm, 176 W; the water's inertia, 0.64 % and 2.7 %; Hamrock's pocket
0.5335; Snoeijer and van der Weele's 412 s; the closed forms against the
equation stepped by hand; the refusals; and the checks' figures held to their
words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import stone_figures
from staunlabor.domain.experiments import water_film_stone as w

pytestmark = pytest.mark.unit

PAGE = w.Stone()
DRY = w.Stone(flow_l_min=0.0)
HEAVY = w.Stone(mass_kg=16_000.0)
FLOOD = w.Stone(flow_l_min=60.0)


def bar(pa: float) -> str:
    return f"{pa / 1e5:.2f}"


def minutes(seconds: float, digits: int = 1) -> str:
    return f"{seconds / 60:.{digits}f}"


def test_the_page_s_column_of_granite():
    assert PAGE.mass_kg == 8000.0 and PAGE.radius_m == 0.5 and PAGE.pocket == 0.53
    assert PAGE.flow_l_min == 20.0 and PAGE.force_n == 100.0 and w.PUSH_S == 5.0
    f = stone_figures(PAGE)
    assert f"{f.height_m:.2f}" == "3.70"
    assert f"{f.weight_n / 1000:.1f}" == "78.5"
    assert f.inertia_kg_m2 == pytest.approx(1000.0, rel=1e-15)
    # Snoeijer and van der Weele's granite and water.
    assert w.GRANITE_KG_M3 == 2750.0 and w.WATER_PA_S == 1.00e-3 and w.FRICTION == 0.6


def test_the_pocket_carries_it_with_1_76_bar_after_3_56_to_lift_it():
    f = stone_figures(PAGE)
    assert bar(f.carry_pa) == "1.76" and bar(f.lift_pa) == "3.56"
    # Lifting takes a good twice what then carries it: the pocket's 0.2206 m² alone.
    assert f"{f.lift_pa / f.carry_pa:.1f}" == "2.0" and f.lift_pa > 2 * f.carry_pa
    assert f"{math.pi * 0.265**2:.4f}" == "0.2206"
    # A bar on average over the foot, about as much as the air's own.
    assert f"{f.mean_pa / 1e5:.1f}" == "1.0"
    # The pressure under the foot, summed by the midpoint rule, is the weight.
    n = 20_000
    rings = sum(w.pressure_pa(PAGE, (k + 0.5) * 0.5 / n) * 2 * math.pi * (k + 0.5) * 0.5 / n for k in range(n))
    assert rings * 0.5 / n == pytest.approx(f.weight_n, rel=1e-7)
    # Whatever the flow or the water: the same pressure carries the same stone.
    assert stone_figures(FLOOD).carry_pa == f.carry_pa
    # Out at the edge it is the air's; in the pocket the same all over.
    assert w.pressure_pa(PAGE, 0.5) == 0.0
    assert w.pressure_pa(PAGE, 0.0) == w.pressure_pa(PAGE, 0.265) == f.carry_pa


def test_20_litres_a_minute_keep_a_film_of_0_132_mm_with_58_8_w():
    f = stone_figures(PAGE)
    assert f.floats and f.film_m is not None
    assert f"{f.film_m * 1000:.3f}" == "0.132"
    assert f"{f.pump_w:.1f}" == "58.8"
    # ln(R/r_i) of the page's pocket, as the check's words write it.
    assert f"{math.log(1 / 0.53):.4f}" == "0.6349"
    # The film grows as the cube root of the flow: eight times the water, twice the film.
    one, eight = stone_figures(w.Stone(flow_l_min=10.0)).film_m, stone_figures(w.Stone(flow_l_min=80.0)).film_m
    assert one is not None and eight is not None and eight / one == pytest.approx(2.0, rel=1e-12)
    # The flow through the film, summed from its velocity across it, is the pump's.
    q = math.pi * f.film_m**3 * f.carry_pa / (6 * w.WATER_PA_S * math.log(1 / 0.53))
    assert q * 60_000 == pytest.approx(20.0, rel=1e-12)


def test_the_film_holds_it_back_with_0_686_and_lets_it_run_24_3_minutes():
    f = stone_figures(PAGE)
    assert f.drag_n_m_s is not None and f.tau_s is not None and f.tenth_s is not None
    assert f"{f.drag_n_m_s:.3f}" == "0.686"
    assert f"{f.carry_pa:.0f}" == "176381"
    assert minutes(f.tau_s) == "24.3" and minutes(f.tenth_s, 0) == "56"
    # Snoeijer and van der Weele's form: the time constant is the column's height
    # times the film times granite's density over water's viscosity, here with
    # the pocket's share of the foot left out of the drag.
    height = f.height_m
    expected = w.GRANITE_KG_M3 * height * f.film_m / (w.WATER_PA_S * (1 - 0.53**4))
    assert f.tau_s == pytest.approx(expected, rel=1e-12)


def test_a_hand_s_100_n_for_5_s_turn_it_at_2_38_a_minute_for_57_9_turns():
    f = stone_figures(PAGE)
    assert f"{f.pushed_rad_s:.3f}" == "0.250"
    assert f"{f.pushed_rad_s * 60 / (2 * math.pi):.2f}" == "2.38"
    assert f"{2 * math.pi / f.pushed_rad_s:.1f}" == "25.2"
    assert f"{f.rim_m_s * 100:.1f}" == "12.5"
    assert f.hold_n is not None and f"{f.hold_n:.2f}" == "0.34"
    assert f.hold_n == w.hold_n(PAGE, f.rim_m_s)
    # The hand's 100 N, about the weight of 10 kg.
    assert f"{100 / 9.80665:.0f}" == "10"
    assert f"{f.turns:.1f}" == "57.9"
    # The link preview's moment, a minute after the push began: still at 2.30 rpm.
    preview = w.course(PAGE, 0.0, w.PUSH_S, 60.0)
    assert f"{preview.omega_rad_s * 60 / (2 * math.pi):.2f}" == "2.30"
    # Ten minutes after the hand lets go.
    later = w.course(PAGE, 0.0, w.PUSH_S, w.PUSH_S + 600.0)
    assert f"{later.omega_rad_s:.3f}" == "0.165"
    # While it pushes the film hardly matters: nearly F·R·t/I.
    assert f.pushed_rad_s == pytest.approx(100 * 0.5 * 5 / 1000, rel=2e-3)


def test_the_closed_form_follows_the_equation_stepped_by_hand():
    """``I·dω/dt = F·R − c·ω`` by Euler's rule in steps of a hundredth of a
    second: pushed for 5 s, then let go for two minutes; the angle summed."""
    f = stone_figures(PAGE)
    assert f.drag_n_m_s is not None
    omega, angle, step = 0.0, 0.0, 0.01
    for k in range(1, 12_501):
        torque = (50.0 if k * step <= 5.0 else 0.0) - f.drag_n_m_s * omega
        angle += step * omega
        omega += step * torque / f.inertia_kg_m2
        if k % 2500 == 0:
            exact = w.course(PAGE, 0.0, w.PUSH_S, k * step)
            assert exact.omega_rad_s == pytest.approx(omega, rel=1e-4)
            assert exact.angle_rad == pytest.approx(angle, rel=2e-3)


def test_stone_on_stone_it_takes_37_1_kn_at_the_rim():
    f = stone_figures(DRY)
    assert not f.floats and f.film_m is None and f.tau_s is None and f.pump_w == 0.0
    assert f"{f.dry_n_m / 1000:.1f}" == "18.6" and f"{f.dry_push_n / 1000:.1f}" == "37.1"
    # The land's lever, as the check's words write it.
    assert f"{(0.5**3 - 0.265**3) / (0.5**2 - 0.265**2):.4f}" == "0.5918"
    assert w.hold_n(DRY, 0.1) is None
    # The hand's 100 N move nothing.
    assert f.pushed_rad_s == 0.0 and f.turns == 0.0
    # More than a hundred thousand times what the film holds it back with.
    page = stone_figures(PAGE)
    assert page.hold_n is not None and f.dry_push_n / page.hold_n > 100_000
    # Turning when the pump stops, it stands within a fiftieth of a second.
    stopped = w.spin(DRY, page.pushed_rad_s, False, 0.02)
    assert stopped.omega_rad_s == 0.0 and stopped.angle_rad > 0
    assert w.spin(DRY, page.pushed_rad_s, False, 1.0) == stopped
    # Within the engine's bounds no hand turns a stone without water.
    light = w.Stone(mass_kg=500.0, radius_m=0.2, pocket=0.9, flow_l_min=0.0, force_n=1000.0)
    assert stone_figures(light).dry_push_n > 1000.0


def test_twice_the_weight_on_the_same_pump_thins_the_film_by_the_cube_root():
    f, page = stone_figures(HEAVY), stone_figures(PAGE)
    assert f.film_m is not None and page.film_m is not None and f.tau_s is not None
    assert f.film_m / page.film_m == pytest.approx(2 ** (-1 / 3), rel=1e-12)
    assert f"{f.film_m * 1000:.3f}" == "0.105" and bar(f.carry_pa) == "3.53"
    assert minutes(f.tau_s) == "38.6"


def test_three_times_the_flow_a_thicker_film_and_more_inertia():
    f = stone_figures(FLOOD)
    assert f.film_m is not None and f.suction_share is not None
    assert f"{f.film_m * 1000:.3f}" == "0.190" and f"{f.pump_w:.0f}" == "176"
    assert f"{100 * f.suction_share:.1f}" == "2.7"
    page = stone_figures(PAGE)
    assert page.suction_share is not None and f"{100 * page.suction_share:.2f}" == "0.64"
    # The most the page lets the pump press, still under a tenth.
    most = stone_figures(w.Stone(flow_l_min=100.0))
    assert most.suction_share is not None and most.suction_share < 0.1


def test_hamrock_s_pocket_for_the_least_pumping():
    best = w.best_pocket()
    assert f"{best:.4f}" == "0.5335" and f"{best:.2f}" == "0.53"
    assert math.log(1 / best) == pytest.approx((1 / best**2 - 1) / 4, rel=1e-12)

    def power(pocket: float) -> float:
        """Hamrock's pumping power for a film of one thickness, but for its
        constant factor: ``p_r²/ln(R/r_i)``. At one flow instead the power
        only falls as the pocket grows, with the pressure."""
        p = w.carry_pa(w.Stone(pocket=pocket))
        return p * p / math.log(1 / pocket)

    assert power(best) < power(best - 0.01) and power(best) < power(best + 0.01)


def test_snoeijer_and_van_der_weele_s_estimate_and_measurement():
    """Their granite ball of a metre in Patras, a film of 0.3 mm: ``ρ·R·h/μ``
    with the engine's granite and water is 412 s, "of the order of 400 s"; they
    measured 220 s, about half."""
    estimate = w.GRANITE_KG_M3 * 0.5 * 0.3e-3 / w.WATER_PA_S
    assert f"{estimate:.0f}" == "412"
    assert 220.0 / estimate == pytest.approx(0.5, abs=0.05)


def test_the_refusals():
    with pytest.raises(ValueError, match="500 kg to 30 tonnes"):
        w.Stone(mass_kg=100.0)
    with pytest.raises(ValueError, match=r"0\.2 to 1\.5 m"):
        w.Stone(radius_m=math.nan)
    with pytest.raises(ValueError, match="nine tenths"):
        w.Stone(pocket=1.0)
    with pytest.raises(ValueError, match="naught to 120 L/min"):
        w.Stone(flow_l_min=-1.0)
    with pytest.raises(ValueError, match="naught to 1000 N"):
        w.Stone(force_n=2000.0)
    with pytest.raises(ValueError, match="naught to its radius"):
        w.pressure_pa(PAGE, 0.6)
    with pytest.raises(ValueError, match="one way"):
        w.spin(PAGE, -1.0, False, 1.0)
    with pytest.raises(ValueError, match="seconds on"):
        w.spin(PAGE, 0.0, False, -1.0)
    with pytest.raises(ValueError, match="push lasts"):
        w.course(PAGE, 0.0, -1.0, 1.0)
    with pytest.raises(ValueError, match="rim moves one way"):
        w.hold_n(PAGE, -1.0)


def test_the_six_checks_hold():
    found = results("stone")
    assert [r.key for r in found] == ["weight", "lift", "film", "pocket", "spin_down", "dry"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("stone")}
    assert f"{found['weight'].expected:.0f}" == "78453"
    assert f"{found['lift'].expected:.0f}" == "355606" and bar(found["lift"].expected) == "3.56"
    assert f"{found['film'].expected * 1000:.4f}" == "0.1318"
    assert f"{found['pocket'].measured:.4f}" == "0.5335" and found["pocket"].tolerance == 0.01
    assert f"{100 * found['pocket'].deviation:.1f}" == "0.7"
    assert f"{found['spin_down'].expected:.4f}" == "0.1654" and found["spin_down"].tolerance == 1e-9
    assert f"{found['dry'].expected:.0f}" == "37143"
    assert found["dry"].setting["flow_l_min"] == 0.0
    for r in found.values():
        assert r.setting["mass_kg"] == 8000.0 and r.setting["radius_m"] == 0.5 and r.setting["force_n"] == 100.0
