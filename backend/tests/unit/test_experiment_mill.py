"""The millstone in a circle: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import edge_mill as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

MILL = e.Mill()
RING = replace(MILL, shape="ring")


def _share(m: e.Mill) -> float:
    """What the page shows beyond the weight, as a share of it."""
    f = e.figures(m)
    return f.extra_n / f.weight_n


def test_the_page_s_mill_is_a_stone_disc_of_50_cm_and_a_tonne_80_cm_from_the_shaft_at_30_turns_a_minute():
    assert (MILL.radius_m, MILL.track_m, MILL.mass_kg, MILL.shape, MILL.rpm) == (0.5, 0.8, 1000.0, "disc", 30.0)
    f = e.figures(MILL)
    assert f.turn_rad_s == pytest.approx(math.pi, rel=1e-15)
    assert f.spin_inertia_kg_m2 == pytest.approx(125.0, rel=1e-15)
    assert f.weight_n == pytest.approx(9806.65, rel=1e-15)


def test_rolling_it_turns_1_6_times_as_fast_as_the_shaft_48_times_a_minute():
    f = e.figures(MILL)
    assert MILL.track_m / MILL.radius_m == pytest.approx(1.6)
    assert f.spin_rad_s * 60 / (2 * math.pi) == pytest.approx(48.0, rel=1e-14)
    # The point on the track stands still: the middle goes round at Ω·R, the rim back at ω·a.
    assert f.turn_rad_s * MILL.track_m - f.spin_rad_s * MILL.radius_m == pytest.approx(0.0, abs=1e-14)


def test_its_spin_is_628_kg_m2_s_and_turning_it_takes_1974_n_m():
    f = e.figures(MILL)
    assert f"{f.spin_momentum:.0f}" == "628"
    assert f"{f.torque_n_m:.0f}" == "1974"
    assert f.torque_n_m == pytest.approx(f.spin_momentum * f.turn_rad_s, rel=1e-15)


def test_it_presses_2_47_kn_more_a_quarter_of_its_weight_and_the_scale_shows_1252_kg():
    f = e.figures(MILL)
    assert f"{f.extra_n / 1000:.2f}" == "2.47"
    assert f"{100 * _share(MILL):.1f}" == "25.2"
    assert f"{f.scale_kg:.0f}" == "1252"
    assert f.press_n == pytest.approx(f.weight_n + f.extra_n, rel=1e-15)
    assert f.press_ratio == pytest.approx(1 + _share(MILL), rel=1e-15)


def test_the_extra_push_times_the_lever_is_the_torque_the_turning_spin_takes():
    for m in (MILL, RING, replace(MILL, radius_m=0.2, track_m=2.0, rpm=-90.0), replace(MILL, rpm=0.0)):
        f = e.figures(m)
        assert f.extra_n * m.track_m == pytest.approx(f.torque_n_m, rel=1e-14, abs=1e-12)


def test_the_push_follows_from_the_torque_about_the_hinge_worked_out_with_vectors():
    """Independently of the engine's closed form: the wheel's whole angular
    momentum about the hinge as a vector, the spin along the axle and its own
    turn about the vertical (a disc's ``m·a²/4`` across, moved out by ``R``),
    differentiated numerically as the shaft turns; its level part across the
    axle must come from gravity and the track at the lever ``R``."""
    for m, across in ((MILL, MILL.mass_kg * MILL.radius_m**2 / 4), (RING, RING.mass_kg * RING.radius_m**2 / 2)):
        big_omega = 2 * math.pi * m.rpm / 60
        spin = e.spin_inertia_kg_m2(m) * big_omega * m.track_m / m.radius_m

        def momentum(
            t: float, m: e.Mill = m, big_omega: float = big_omega, spin: float = spin, across: float = across
        ) -> tuple[float, ...]:
            phi = big_omega * t
            out = (math.cos(phi), math.sin(phi), 0.0)
            # The spin points in, along the axle; the wheel's turn about the vertical, and its middle's.
            upright = (across + m.mass_kg * m.track_m**2) * big_omega
            return (-spin * out[0], -spin * out[1], upright)

        h = 1e-6
        rate = [(a - b) / (2 * h) for a, b in zip(momentum(h), momentum(-h), strict=True)]
        # At t = 0 the axle lies along x: the level line square to it is y.
        # Torque about the hinge: gravity at (R, 0, 0) gives +m·g·R about y, the track at (R, 0, −a) gives −N·R.
        press = (m.mass_kg * G * m.track_m - rate[1]) / m.track_m
        assert press == pytest.approx(e.figures(m).press_n, rel=1e-8)
        assert rate[0] == pytest.approx(0.0, abs=1e-6) and rate[2] == pytest.approx(0.0, abs=1e-6)


def test_turned_the_other_way_it_presses_just_as_hard():
    back = e.figures(replace(MILL, rpm=-30.0))
    ahead = e.figures(MILL)
    assert back.spin_rad_s == -ahead.spin_rad_s
    assert back.extra_n == ahead.extra_n and back.scale_kg == ahead.scale_kg and back.pull_n == ahead.pull_n


def test_the_share_is_a_omega_squared_over_2g_whatever_the_mass_and_the_track():
    expected = MILL.radius_m * math.pi**2 / (2 * G)
    for m in (
        MILL,
        replace(MILL, mass_kg=50.0),
        replace(MILL, track_m=2.0),
        replace(MILL, mass_kg=3000.0, track_m=0.3),
    ):
        assert _share(m) == pytest.approx(expected, rel=1e-14)
    # Twice the radius, twice the share; twice the turn, four times.
    assert _share(replace(MILL, radius_m=1.0)) == pytest.approx(2 * expected, rel=1e-14)
    assert _share(replace(MILL, rpm=60.0)) == pytest.approx(4 * expected, rel=1e-14)


def test_a_ring_of_the_same_mass_presses_twice_as_much_more_50_3_percent_1503_kg():
    assert _share(RING) == pytest.approx(2 * _share(MILL), rel=1e-15)
    assert f"{100 * _share(RING):.1f}" == "50.3"
    assert f"{e.figures(RING).scale_kg:.0f}" == "1503"


def test_the_disc_presses_twice_its_weight_at_59_8_turns_a_minute_the_ring_at_42_3():
    f = e.figures(MILL)
    assert f"{f.twice_rpm:.1f}" == "59.8"
    assert f"{e.figures(RING).twice_rpm:.1f}" == "42.3"
    assert e.figures(replace(MILL, rpm=f.twice_rpm)).press_ratio == pytest.approx(2.0, rel=1e-14)
    assert e.figures(replace(RING, rpm=e.figures(RING).twice_rpm)).press_ratio == pytest.approx(2.0, rel=1e-14)
    # The bigger the wheel, the slower: as one over the root of its radius.
    assert e.figures(replace(MILL, radius_m=0.125)).twice_rpm == pytest.approx(2 * f.twice_rpm, rel=1e-14)


def test_magnus_s_wheel_of_20_cm_at_100_turns_a_minute_presses_more_than_its_weight_besides_it():
    share = _share(replace(MILL, radius_m=0.2, rpm=100.0))
    assert share > 1
    assert f"{100 * share:.1f}" == "111.8"


def test_the_axle_pulls_the_wheel_in_with_7_9_kn_and_the_hinge_holds_it_down_with_the_extra_push():
    f = e.figures(MILL)
    assert f"{f.pull_n / 1000:.1f}" == "7.9"
    assert f.pull_n == pytest.approx(MILL.mass_kg * MILL.track_m * math.pi**2, rel=1e-15)


def test_still_it_presses_with_its_weight_alone():
    f = e.figures(replace(MILL, rpm=0.0))
    assert (f.extra_n, f.pull_n, f.spin_momentum, f.torque_n_m) == (0.0, 0.0, 0.0, 0.0)
    assert f.press_ratio == 1.0 and f.scale_kg == pytest.approx(1000.0, rel=1e-15)


def test_the_engine_refuses_what_no_mill_can_be():
    for bad, words in (
        ({"radius_m": 0.04}, "radius"),
        ({"radius_m": 2.5}, "radius"),
        ({"track_m": 0.05}, "from the shaft"),
        ({"track_m": 6.0}, "from the shaft"),
        ({"mass_kg": 0.0}, "weighs"),
        ({"mass_kg": 2e5}, "weighs"),
        ({"shape": "cone"}, "disc or a ring"),
        ({"rpm": 601.0}, "either way"),
        ({"rpm": -601.0}, "either way"),
        ({"rpm": math.nan}, "either way"),
    ):
        with pytest.raises(ValueError, match=words):
            e.Mill(**bad)  # type: ignore[arg-type]


def test_the_six_checks_hold():
    found = results("mill")
    assert [r.key for r in found] == ["spin", "magnus", "twice", "ring", "couple", "pull"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, True, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("mill")}
    assert f"{found['spin'].measured:.2f}" == "5.03"
    assert f"{found['magnus'].expected:.3f}" == "1.118"
    assert found["magnus"].setting["radius_m"] == 0.2 and found["magnus"].setting["rpm"] == 100.0
    assert f"{found['twice'].expected:.2f}" == "59.81"
    assert f"{found['ring'].measured:.4f}" == "0.5032"
    assert f"{found['couple'].measured:.0f}" == "2467"
    assert f"{found['pull'].expected:.0f}" == "7896"
    assert found["twice"].setting == {
        "radius_m": 0.5,
        "track_m": 0.8,
        "mass_kg": 1000.0,
        "shape": "disc",
        "rpm": pytest.approx(59.808, abs=5e-4),
    }
