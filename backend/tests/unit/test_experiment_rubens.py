"""Rubens' flame tube's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the pipe's
tones in propane, air and methane, how far the sound swings at the cap in tune
and between, the flames there, the dip of the flow and where it turns over,
the spacing of the tall flames and the speed it gives. The steady sound's
closed form is held to the wave equation it solves, by differences written
here, and the flow's closed form to the average it stands for, by a sum.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rubens

pytestmark = pytest.mark.unit

TUBE = rubens.Tube()
SIXTH = rubens.mode_hz(TUBE, 6)


def _average(ratio: float, points: int = 200_000) -> float:
    """``⟨√max(0, 1 + r·sin θ)⟩`` by the midpoint rule: the flow's definition, summed."""
    return sum(math.sqrt(max(0.0, 1 + ratio * math.sin(2 * math.pi * (i + 0.5) / points))) for i in range(points)) / (
        points
    )


def test_the_page_s_pipe_is_a_metre_and_a_half_of_propane_with_sixty_holes():
    assert (TUBE.length_m, TUBE.gas, TUBE.damping_per_s, TUBE.drive_pa, TUBE.gas_pa) == (
        1.5,
        "propane",
        40.0,
        25.0,
        150.0,
    )
    holes = rubens.holes_m(TUBE)
    assert len(holes) == 60
    assert holes[0] == pytest.approx(0.0125) and holes[-1] == pytest.approx(1.4875)
    assert all(b - a == pytest.approx(0.025) for a, b in itertools.pairwise(holes))
    assert rubens.SOUND_M_S == {"propane": 246.59, "methane": 445.01, "air": 343.0}
    assert rubens.START_HZ == 450.0


def test_the_pipe_s_tones_are_whole_half_waves_82_2_hz_apart_in_propane():
    assert [round(rubens.mode_hz(TUBE, n), 1) for n in range(1, 7)] == [82.2, 164.4, 246.6, 328.8, 411.0, 493.2]
    assert rubens.half_waves(TUBE, SIXTH) == pytest.approx(6.0)
    assert rubens.half_wave_m(TUBE, SIXTH) == pytest.approx(0.25)
    # The page starts between the fifth and the sixth.
    assert 5 < rubens.half_waves(TUBE, rubens.START_HZ) < 6
    assert round(rubens.mode_hz(replace(TUBE, gas="air"), 1), 1) == 114.3
    assert round(rubens.mode_hz(replace(TUBE, gas="methane"), 1), 1) == 148.3


def test_the_sound_peaks_at_the_tones_a_little_below_them_by_the_losses():
    for n in range(1, 8):
        shift = rubens.resonance_hz(TUBE, n) / rubens.mode_hz(TUBE, n) - 1
        assert -8e-4 < shift < 0
    assert rubens.resonance_hz(TUBE, 1) / rubens.mode_hz(TUBE, 1) - 1 == pytest.approx(-7.5e-4, abs=1e-5)
    air = replace(TUBE, gas="air")
    assert rubens.resonance_hz(air, 1) / rubens.mode_hz(air, 1) - 1 == pytest.approx(-3.9e-4, abs=1e-5)


def test_the_steady_sound_solves_the_damped_wave_equation_holds_the_cap_and_takes_the_loudspeaker_s_wave():
    k = rubens.wavenumber(TUBE, SIXTH)
    omega = 2 * math.pi * SIXTH
    c = rubens.sound_m_s(TUBE)
    # k² = (ω² − iγω)/c², the time-harmonic damped wave equation.
    assert k * k == pytest.approx((omega * omega - 1j * TUBE.damping_per_s * omega) / c**2, rel=1e-12)
    h = 1e-4
    for x in (0.1, 0.37, 0.75, 1.2):
        p = rubens.pressure(TUBE, SIXTH, x)
        second = (rubens.pressure(TUBE, SIXTH, x + h) - 2 * p + rubens.pressure(TUBE, SIXTH, x - h)) / h**2
        assert abs(second + k * k * p) < 1e-5 * abs(k * k) * max(abs(p), 1.0)
    end = TUBE.length_m
    at_cap = (rubens.pressure(TUBE, SIXTH, end) - rubens.pressure(TUBE, SIXTH, end - h)) / h
    assert abs(at_cap) < 1e-3 * abs(k) * abs(rubens.pressure(TUBE, SIXTH, end))
    at_speaker = (rubens.pressure(TUBE, SIXTH, h) - rubens.pressure(TUBE, SIXTH, -h)) / (2 * h)
    assert at_speaker == pytest.approx(-1j * k * TUBE.drive_pa, rel=1e-6)


def test_the_swing_is_the_pressure_s_modulus_and_the_strobe_its_real_part_turned():
    for hz in (rubens.START_HZ, SIXTH, 100.0):
        for x in (0.0, 0.3, 0.91, 1.5):
            p = rubens.pressure(TUBE, hz, x)
            assert rubens.amplitude_pa(TUBE, hz, x) == pytest.approx(abs(p), rel=1e-12)
            assert rubens.pressure_pa(TUBE, hz, x, 0.0) == pytest.approx(p.real, rel=1e-12)
            turned = (p * complex(math.cos(1.0), math.sin(1.0))).real
            assert rubens.pressure_pa(TUBE, hz, x, 1.0) == pytest.approx(turned, rel=1e-9, abs=1e-9)


def test_in_tune_both_ends_are_pressure_antinodes_and_the_nodes_stand_half_a_wave_apart():
    swing = [rubens.amplitude_pa(TUBE, SIXTH, TUBE.length_m * i / 600) for i in range(601)]
    # Both ends are crests of the swing, the loudspeaker's the widest of all:
    # the wave fades away from it.
    assert swing[-1] > swing[-2] and swing[0] > swing[1]
    assert swing[0] == max(swing)
    nodes = [i for i in range(1, 600) if swing[i] < swing[i - 1] and swing[i] <= swing[i + 1]]
    assert len(nodes) == 6
    assert [round(TUBE.length_m * i / 600, 3) for i in nodes] == [0.125, 0.375, 0.625, 0.875, 1.125, 1.375]


def test_in_tune_the_cap_swings_205_pa_137_db_eight_times_the_loudspeaker_s_wave_and_between_25_pa():
    f = rubens.figures(TUBE, SIXTH)
    assert round(f.end_pa) == 205
    assert round(f.end_db) == 137
    assert round(f.end_pa / TUBE.drive_pa, 1) == 8.2
    # About 2c·P₀/(γL): 205.5 Pa.
    limit = 2 * rubens.sound_m_s(TUBE) * TUBE.drive_pa / (TUBE.damping_per_s * TUBE.length_m)
    assert f.end_pa == pytest.approx(limit, rel=3e-3)
    between = rubens.amplitude_pa(TUBE, 6.5 * rubens.mode_hz(TUBE, 1), TUBE.length_m)
    assert round(between) == 25
    # Every tone rings as loud, the losses one rate.
    for n in (1, 3, 9):
        assert rubens.amplitude_pa(TUBE, rubens.mode_hz(TUBE, n), TUBE.length_m) == pytest.approx(f.end_pa, rel=3e-3)


def test_the_flow_is_the_average_of_the_root_over_a_swing_cut_off_where_the_pressure_falls_below_the_room_s():
    for ratio in (0.0, 0.1, 0.5, 0.9, 1.0, 1.2, 1.533, 2.0, 4.33, 7.0, 16.4):
        assert rubens.flow(ratio) == pytest.approx(_average(ratio), rel=1e-7)
    assert rubens.flow(0.0) == 1.0
    # At r = 1 the root is |sin(θ/2) + cos(θ/2)|: its average is 2√2/π.
    assert rubens.flow(1.0) == pytest.approx(2 * math.sqrt(2) / math.pi, rel=1e-15)
    assert rubens.flow(1.0 + 1e-12) == pytest.approx(rubens.flow(1.0), rel=1e-9)


def test_the_elliptic_integrals_meet_their_tables():
    k, e = rubens._elliptic(0.0)
    assert k == e == pytest.approx(math.pi / 2, rel=1e-15)
    k, e = rubens._elliptic(0.5)
    assert k == pytest.approx(1.8540746773013719, rel=1e-14)
    assert e == pytest.approx(1.3506438810476755, rel=1e-14)
    with pytest.raises(ValueError):
        rubens._elliptic(1.0)


def test_a_flame_is_lowest_0_844_where_the_sound_swings_1_53_times_the_gas_pressure_and_back_at_4_33_times():
    assert round(rubens.LOWEST_RATIO, 2) == 1.53
    assert round(rubens.LOWEST_FLOW, 3) == 0.844
    assert round(rubens.TURN_RATIO, 2) == 4.33
    assert rubens.flow(rubens.TURN_RATIO) == pytest.approx(1.0, abs=1e-12)
    # Falling up to the lowest, rising after it.
    ratios = [i / 100 for i in range(0, 800)]
    for a, b in itertools.pairwise(ratios):
        if b <= rubens.LOWEST_RATIO:
            assert rubens.flow(b) < rubens.flow(a)
        elif a >= rubens.LOWEST_RATIO:
            assert rubens.flow(b) > rubens.flow(a)
    # With the page's gas pressure, the turn is a sound of 147 dB.
    assert round(20 * math.log10(rubens.TURN_RATIO * TUBE.gas_pa / math.sqrt(2) / rubens.REFERENCE_PA)) == 147


def test_at_the_start_the_flames_stand_nearly_level():
    f = rubens.figures(TUBE, rubens.START_HZ)
    assert f.tallest is not None and f.shortest is not None
    assert f.tallest - f.shortest < 0.002
    assert round(f.end_pa) == 25
    assert f.gulping is False
    assert f.nearest == 5


def test_at_the_sixth_tone_six_tall_flames_stand_at_the_nodes_and_the_flames_at_the_antinodes_are_15_percent_lower():
    f = rubens.figures(TUBE, SIXTH)
    assert f.tall == 6
    assert f.tall_at_nodes is True
    assert round(f.shortest or 0, 3) == 0.847
    assert round(f.tallest or 0, 3) == 0.997
    assert round(1 - (f.shortest or 0) / (f.tallest or 1), 2) == 0.15
    assert round(f.end_ratio, 2) == 1.37
    assert f.gulping is True
    # The tall flames stand at the nodes: the quietest holes.
    row = rubens.flames(TUBE, SIXTH)
    swings = [rubens.amplitude_pa(TUBE, SIXTH, x) for x in rubens.holes_m(TUBE)]
    tall = [i for i in range(1, 59) if row[i] > row[i - 1] and row[i] >= row[i + 1]]
    quiet = [i for i in range(1, 59) if swings[i] < swings[i - 1] and swings[i] <= swings[i + 1]]
    assert tall == quiet


def test_at_the_third_tone_three_tall_flames_stand_between_four_short_ones():
    third = rubens.mode_hz(TUBE, 3)
    assert rubens.tall_flames(TUBE, third) == 3
    row = rubens.flames(TUBE, third)
    short = [i for i in range(60) if (i == 0 or row[i] < row[i - 1]) and (i == 59 or row[i] <= row[i + 1])]
    assert len(short) == 4


def test_a_loud_loudspeaker_turns_the_flames_over_tallest_where_the_sound_swings_most():
    loud = replace(TUBE, drive_pa=300.0)
    f = rubens.figures(loud, SIXTH)
    assert f.tall_at_nodes is False
    assert round(f.tallest or 0, 2) == 1.64
    assert f.tall == 7
    # The holes stand 1.25 cm either side of each node, never on one: the
    # quietest flame there feels a little sound, and the row turns over
    # between 70 and 75 Pa, a little before the cap reaches 4.33 times the gas pressure.
    assert rubens.figures(replace(TUBE, drive_pa=70.0), SIXTH).tall_at_nodes is True
    assert rubens.figures(replace(TUBE, drive_pa=75.0), SIXTH).tall_at_nodes is False


def test_the_tall_flames_stand_half_a_wave_apart_and_give_the_gas_s_speed():
    spacing = rubens.flame_spacing_m(TUBE, SIXTH)
    assert spacing == pytest.approx(0.25, rel=1e-4)
    assert 2 * spacing * SIXTH == pytest.approx(246.59, rel=1e-4)
    methane = replace(TUBE, gas="methane", drive_pa=12.0)
    tone = rubens.mode_hz(methane, 6)
    assert round(tone, 2) == 890.02
    assert 2 * rubens.flame_spacing_m(methane, tone) * tone == pytest.approx(445.01, rel=1e-4)
    with pytest.raises(ValueError, match="no longer stand at the nodes"):
        rubens.flame_spacing_m(replace(TUBE, drive_pa=100.0), SIXTH)
    with pytest.raises(ValueError, match="fewer than two"):
        rubens.flame_spacing_m(TUBE, 100.0)


def test_air_carries_the_sound_and_shows_no_flames():
    air = replace(TUBE, gas="air")
    assert not rubens.burns(air)
    with pytest.raises(ValueError, match="does not burn"):
        rubens.flames(air, 300.0)
    with pytest.raises(ValueError, match="does not burn"):
        rubens.flame_spacing_m(air, 300.0)
    f = rubens.figures(air, rubens.mode_hz(air, 2))
    assert (f.tallest, f.shortest, f.tall, f.tall_at_nodes, f.gulping) == (None, None, None, None, None)
    assert f.sound_m_s == 343.0


def test_the_bad_inputs_are_refused():
    for bad in (
        {"length_m": 0.4},
        {"length_m": 5.1},
        {"gas": "helium"},
        {"damping_per_s": 0.5},
        {"damping_per_s": 401},
        {"drive_pa": 0},
        {"drive_pa": 2001},
        {"gas_pa": 9},
        {"gas_pa": 5001},
    ):
        with pytest.raises(ValueError):
            rubens.Tube(**bad)
    with pytest.raises(ValueError):
        rubens.mode_hz(TUBE, 0)
    with pytest.raises(ValueError):
        rubens.wavenumber(TUBE, 19.9)
    with pytest.raises(ValueError):
        rubens.wavenumber(TUBE, 2000.1)
    with pytest.raises(ValueError):
        rubens.flow(-0.1)


def test_the_six_checks_hold():
    found = results("rubens")
    assert [r.key for r in found] == ["fundamental", "air", "spacing", "tall", "speed", "flow"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("rubens")}
    assert round(found["fundamental"].measured, 2) == 82.13
    assert f"{found['fundamental'].expected:.2f}" == "82.20"
    assert round(found["fundamental"].deviation * 100, 2) == 0.08
    assert round(found["air"].measured, 2) == 114.29
    assert round(found["air"].expected, 2) == 114.33
    assert round(found["spacing"].measured, 3) == 24.998
    assert found["spacing"].expected == pytest.approx(25.0)
    assert round(found["spacing"].setting["tone_hz"], 2) == 493.18
    assert round(found["tall"].setting["tone_hz"], 2) == 246.59
    assert f"{found['speed'].measured:.2f}" == "445.00"
    assert round(found["speed"].setting["tone_hz"], 2) == 890.02
    assert found["speed"].setting["drive_pa"] == 12.0
    assert round(found["flow"].setting["drive_pa"], 2) == 36.59
    assert round(found["flow"].measured, 4) == round(found["flow"].expected, 4) == 0.8555
    assert round(found["flow"].measured, 7) == round(found["flow"].expected, 7)
    # At 25 Pa the methane pipe rings so loud that its tall flames leave the nodes.
    with pytest.raises(ValueError, match="no longer stand at the nodes"):
        rubens.flame_spacing_m(replace(TUBE, gas="methane"), rubens.mode_hz(replace(TUBE, gas="methane"), 6))
