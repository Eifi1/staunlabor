"""Euler's disk: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import euler_disk as e
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

TOY = e.Disc()


def test_the_toy_from_10_degrees_whirrs_at_12_3_hz_and_lies_flat_after_495_9_s():
    f = e.figures(TOY)
    assert TOY.radius_m == 0.0375 and TOY.mass_kg == 0.4 and TOY.tilt_deg == 10.0
    assert f.start_hz == pytest.approx(12.32, abs=0.005)
    assert f.stop_s == pytest.approx(495.9, abs=0.05)
    # 8 min 16 s.
    assert divmod(round(f.stop_s), 60) == (8, 16)
    assert f.mass_kg == 0.4


def test_the_whirr_is_the_steady_motion_s_and_the_exact_one_is_0_25_percent_faster_at_10_and_0_6_at_15():
    for deg in (3.0, 10.0, 15.0):
        alpha = math.radians(deg)
        small = e.whirr_rad_s(TOY.radius_m, alpha)
        assert small**2 == pytest.approx(4 * G / (TOY.radius_m * alpha), rel=1e-14)
    # Ω² sin α = 4g/a, the exact steady motion, against the small tilts' Ω² α = 4g/a.
    exact = {deg: math.sqrt(math.radians(deg) / math.sin(math.radians(deg))) for deg in (10.0, 15.0)}
    assert (exact[10.0] - 1) * 100 == pytest.approx(0.25, abs=0.005)
    assert (exact[15.0] - 1) * 100 == pytest.approx(0.6, abs=0.05)
    # The face turns at Ω(1 − cos α); the model's Ω·α²/2 is 0.25 % above it at 10°.
    a = math.radians(10.0)
    assert (a * a / 2) / (1 - math.cos(a)) == pytest.approx(1.0025, abs=0.0001)


def test_the_energy_is_38_5_mj_two_thirds_height_one_third_motion():
    f = e.figures(TOY)
    assert f.energy_j * 1000 == pytest.approx(38.5, abs=0.05)
    assert f.energy_j == pytest.approx(1.5 * TOY.mass_kg * G * TOY.radius_m * math.radians(10.0), rel=1e-14)
    assert f.kinetic_share == pytest.approx(1 / 3, rel=1e-14)
    s = e.state(TOY, 100.0)
    assert s.potential_j == pytest.approx(2 * s.kinetic_j, rel=1e-13)


def test_the_air_takes_the_energy_at_moffatt_s_rate_so_the_tilt_cubed_falls_in_a_straight_line():
    mu = e.AIR_VISCOSITY_PA_S
    t0 = e.stop_s(TOY)
    for t in (0.0, 100.0, 400.0, t0 - 1.0, t0 - 0.01):
        h = 1e-6 * (t0 - t) if t > 0 else 1e-6
        before, after = e.state(TOY, max(0.0, t - h)), e.state(TOY, t + h)
        span = (t + h) - max(0.0, t - h)
        lost = ((before.potential_j + before.kinetic_j) - (after.potential_j + after.kinetic_j)) / span
        alpha = e.state(TOY, t).tilt_rad
        # Φ = π·μ·g·a²/α².
        assert lost == pytest.approx(math.pi * mu * G * TOY.radius_m**2 / alpha**2, rel=1e-5)
    cubes = [e.tilt_rad(TOY, t) ** 3 for t in (0.0, 100.0, 200.0, 300.0)]
    steps = [b - a for a, b in itertools.pairwise(cubes)]
    assert steps[0] == pytest.approx(steps[1], rel=1e-9) and steps[1] == pytest.approx(steps[2], rel=1e-9)
    assert steps[0] == pytest.approx(-100 * e.drain_rad3_s(TOY), rel=1e-9)


def test_the_tilt_falls_as_the_cube_root_and_the_whirr_rises_as_the_minus_sixth_root_of_the_time_left():
    t0 = e.stop_s(TOY)
    lefts = (300.0, 30.0, 3.0, 0.3, 0.03, 0.003)
    states = [e.state(TOY, t0 - s) for s in lefts]
    for (s1, a), (s2, b) in itertools.pairwise(zip(lefts, states, strict=True)):
        assert math.log(a.tilt_rad / b.tilt_rad) / math.log(s1 / s2) == pytest.approx(1 / 3, rel=1e-9)
        assert math.log(a.whirr_rad_s / b.whirr_rad_s) / math.log(s1 / s2) == pytest.approx(-1 / 6, rel=1e-9)
        # The face turns ever slower, as the square root of the time left.
        assert math.log(a.face_rad_s / b.face_rad_s) / math.log(s1 / s2) == pytest.approx(1 / 2, rel=1e-9)


def test_one_second_before_the_end_it_is_tilted_1_26_degrees_and_whirrs_at_34_7_hz():
    f = e.figures(TOY)
    a = (2 * math.pi * e.AIR_VISCOSITY_PA_S * TOY.radius_m / TOY.mass_kg) ** (1 / 3)
    assert f.second_tilt_deg == pytest.approx(math.degrees(a), rel=1e-12)
    assert f.second_tilt_deg == pytest.approx(1.26, abs=0.005)
    assert f.second_hz == pytest.approx(34.7, abs=0.05)


def test_it_leaves_the_table_1_46_ms_before_the_end_at_103_hz_and_0_14_degrees():
    f = e.figures(TOY)
    assert f.lift_off_s * 1000 == pytest.approx(1.46, abs=0.005)
    assert f.end_hz == pytest.approx(103, abs=0.5)
    assert f.end_tilt_deg == pytest.approx(0.14, abs=0.005)
    # There the centre's fall speeds up at g, and faster after.
    end = e.end_s(TOY)
    assert e.state(TOY, end - 1e-12).fall_m_s2 == pytest.approx(G, rel=1e-6)
    assert e.state(TOY, end - 0.01).fall_m_s2 < G
    # Wikipedia's 10⁻² s, 0.005 rad and "500 Hz" for the toy do not follow from its
    # own formula; Ruina reads Moffatt's 500 as 500/s. Ours: 1.46 ms, 0.0025 rad, 647/s.
    assert math.radians(f.end_tilt_deg) == pytest.approx(0.0025, abs=0.0001)
    assert f.end_hz * 2 * math.pi == pytest.approx(647, abs=1)


def test_by_then_the_contact_has_gone_round_7332_times_and_the_mark_on_the_face_62():
    f = e.figures(TOY)
    assert round(f.turns) == 7332
    assert round(f.face_turns) == 62
    # The closed forms are Ω and Ω·α²/2 summed over the time: by the midpoint rule,
    # in time left, crowded towards the end.
    t0, tau = e.stop_s(TOY), e.lift_off_s(TOY)
    n = 200000
    lo, hi = math.log(tau), math.log(t0)
    turned = face = 0.0
    for k in range(n):
        s = math.exp(lo + (hi - lo) * (k + 0.5) / n)
        ds = s * (hi - lo) / n
        alpha = e.tilt_rad(TOY, t0 - s)
        w = e.whirr_rad_s(TOY.radius_m, alpha)
        turned += w * ds
        face += w * alpha * alpha / 2 * ds
    assert turned / (2 * math.pi) == pytest.approx(f.turns, rel=1e-8)
    assert face / (2 * math.pi) == pytest.approx(f.face_turns, rel=1e-8)


def test_the_drawing_s_angles_go_on_from_the_start_and_stand_still_once_it_lies_flat():
    end = e.end_s(TOY)
    s0, s1 = e.state(TOY, 0.0), e.state(TOY, 1.0)
    assert s0.turned_rad == 0.0 and s0.face_turned_rad == 0.0
    assert s1.turned_rad == pytest.approx(s0.whirr_rad_s, rel=1e-3)
    flat = e.state(TOY, end + 5.0)
    assert flat.still and flat.tilt_rad == 0.0 and flat.whirr_rad_s == 0.0 and flat.potential_j == 0.0
    assert flat.turned_rad == pytest.approx(2 * math.pi * e.figures(TOY).turns, rel=1e-14)
    assert e.state(TOY, end).still
    assert not e.state(TOY, end * (1 - 1e-12)).still


def test_from_5_degrees_the_toy_lies_flat_after_62_s_and_the_time_goes_with_the_tilt_cubed():
    low = e.scaled(0.0375, 5.0)
    assert e.figures(low).stop_s == pytest.approx(62.0, abs=0.05)
    assert e.figures(low).stop_s * 8 == pytest.approx(e.figures(TOY).stop_s, rel=1e-12)


def test_air_alone_would_keep_the_toy_going_more_than_three_times_the_150_s_measured():
    # Thorne et al. (2026): the toy spins "for up to 150 s"; the model from 10°: 496 s.
    ratio = e.figures(TOY).stop_s / 150.0
    assert 3 < ratio < 3.5
    assert round(e.figures(TOY).stop_s) == 496


def test_the_scaled_disc_keeps_the_toy_s_proportions_its_mass_with_the_cube_of_its_radius():
    assert e.scaled(0.0375, 10.0) == TOY
    small, large = e.scaled(0.02, 10.0), e.scaled(0.05, 10.0)
    assert small.mass_kg * 1000 == pytest.approx(60.7, abs=0.05)
    assert large.mass_kg * 1000 == pytest.approx(948.1, abs=0.05)
    assert e.scaled(0.025, 10.0).mass_kg * 1000 == pytest.approx(118.5, abs=0.05)
    # t₀ ∝ M/a ∝ a²: 141.1 s at 2 cm, 881.6 s at 5 cm.
    assert e.figures(small).stop_s == pytest.approx(141.1, abs=0.05)
    assert e.figures(large).stop_s == pytest.approx(881.6, abs=0.05)


def test_the_air_s_viscosity_is_the_viscosity_article_s_formula_at_20_c():
    formula = 2.791e-7 * 293.15**0.7355
    assert formula == pytest.approx(1.821e-5, abs=5e-9)
    assert round(formula, 7) == e.AIR_VISCOSITY_PA_S


def test_the_disc_refuses_what_it_cannot_be():
    with pytest.raises(ValueError):
        e.Disc(radius_m=0.001)
    with pytest.raises(ValueError):
        e.Disc(mass_kg=0.0)
    with pytest.raises(ValueError):
        e.Disc(tilt_deg=0.5)
    with pytest.raises(ValueError):
        e.Disc(tilt_deg=25.0)
    with pytest.raises(ValueError):
        e.state(TOY, -1.0)
    with pytest.raises(ValueError):
        e.tilt_rad(TOY, e.stop_s(TOY) + 1.0)


def test_the_disk_s_checks_hold_within_their_tolerances_and_state_what_their_words_say():
    found = {r.key: r for r in checks.results("disk")}
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert found["steady"].measured == pytest.approx(12.32, abs=0.005)
    assert found["energy"].measured * 1000 == pytest.approx(38.51, abs=0.005)
    assert found["tilt_law"].measured == pytest.approx(1 / 3, rel=1e-9)
    assert found["whirr_law"].measured == pytest.approx(-1 / 6, rel=1e-9)
    assert found["stop"].measured == pytest.approx(62.0, abs=0.05)
    assert found["lift_off"].measured * 1000 == pytest.approx(1.344, abs=0.0005)
    assert found["lift_off"].setting["radius_m"] == 0.025
    assert found["lift_off"].setting["mass_kg"] * 1000 == pytest.approx(118.5, abs=0.05)
    assert found["stop"].setting["tilt_deg"] == 5.0
    # Its whirr there: about the hundred turns a second Moffatt computed for the toy.
    small = e.scaled(0.025, 10.0)
    assert e.figures(small).end_hz == pytest.approx(112, abs=0.5)


def test_the_disk_s_checks_quote_their_sources_and_name_the_engine_they_measure():
    cases = checks.cases("disk")
    assert [c.key for c in cases] == ["steady", "energy", "tilt_law", "whirr_law", "stop", "lift_off"]
    assert all(s.quote and s.url.startswith("https://") for c in cases for s in c.sources)
    assert not any(c.derived for c in cases)
    assert checks.fingerprint("disk") != checks.fingerprint("gyroscope")
