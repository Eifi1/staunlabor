"""The reaction that runs back against the physics its page states.

Every figure in the page's sentences is asserted here: 40 of 100 NO₂ single at 25 °C, 29 at 15 °C
and 90 at 80 °C; pressed to half in 0.2 s the gas is 48 °C warm and its NO₂ 2.7 times as dense, where
squeezing alone makes 2, and 54 of 100 are single; a second later it has 39 °C, five seconds later 27 °C;
settled 1.5 times and 30 of 100; pressed in 10 s 31 °C and 1.8 times; let go 2 °C, 0.3 and then 0.7 times;
the reaction's two microseconds and the shock tube's eight; the constants 0.148 and 5.36 bar; the energy's
balance; nothing turning liquid; the colours; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import equilibrium_shift as engine
from staunlabor.domain.experiments import shift_course, shift_figures

pytestmark = pytest.mark.unit

START = engine.Setup()
#: The corners of the sliders: volume, time, glass, pressed or let go.
CORNERS = [
    engine.Setup(volume, press_s, wall_c, release)
    for volume in engine.VOLUMES
    for press_s in engine.PRESSES_S
    for wall_c in engine.WALLS_C
    for release in (False, True)
]


def at(setup: engine.Setup, after_s: float | None = None) -> engine.ShiftFigures:
    """At the start, or ``after_s`` seconds after the piston stands."""
    run = shift_course(setup)
    return shift_figures(setup if after_s is None else replace(setup, seconds=setup.press_s + after_s), run)


def test_at_25_degrees_forty_of_a_hundred_are_single_and_the_constant_is_0_148_bar():
    now = at(START)
    assert round(100 * now.single_share) == 40
    assert f"{now.constant_bar:.3f}" == "0.148" and now.bar == pytest.approx(1)
    assert (now.volume, now.denser) == (1.0, 1.0) and now.celsius == pytest.approx(25)


def test_warm_glass_leaves_ninety_single_and_cool_glass_29():
    assert round(100 * at(replace(START, wall_c=80.0)).single_share) == 90
    assert round(100 * at(replace(START, wall_c=15.0)).single_share) == 29
    assert f"{engine.constant_bar(80 + engine.ICE_K):.2f}" == "5.36"


def test_at_every_moment_the_mixture_keeps_the_law_of_mass_action_and_every_atom():
    for kelvin in (270.0, 298.15, 420.0):
        for units in (0.1, 11.6, 30.0):
            single, pair = engine.mixture(kelvin, units)
            assert single + 2 * pair == pytest.approx(units, rel=1e-12)
            bar = engine.GAS * kelvin / engine.BAR
            assert (single * bar) ** 2 / (pair * bar) == pytest.approx(engine.constant_bar(kelvin), rel=1e-10)


def test_pressed_quickly_to_half_it_turns_2_7_times_as_dense_and_settles_at_1_5():
    pressed = at(START, 0)
    assert f"{pressed.celsius:.0f}" == "48" == f"{pressed.extreme_c:.0f}"
    assert f"{pressed.denser:.1f}" == "2.7" and pressed.extreme == pytest.approx(pressed.denser)
    assert round(100 * pressed.single_share) == 54
    later = [round(at(START, s).celsius) for s in (1, 5)]
    assert later == [39, 27]
    end = at(START, engine.REST_S)
    assert f"{end.settled:.1f}" == "1.5" == f"{end.denser:.1f}"
    assert round(100 * end.single_share) == 30
    assert end.denser == pytest.approx(end.settled, rel=0.01)


def test_squeezed_without_any_reaction_it_would_be_just_twice_as_dense():
    # So the heat has parted pairs: more is brown than before, though the piston asks for fewer.
    before, pressed = at(START), at(START, 0)
    assert pressed.single_share * 2 / before.single_share == pytest.approx(pressed.denser)
    assert pressed.denser > 2 > pressed.settled > 1


def test_pressed_slowly_it_hardly_warms_and_overshoots_less():
    slow = at(replace(START, press_s=10.0), 0)
    assert f"{slow.extreme_c:.0f}" == "31" and f"{slow.extreme:.1f}" == "1.8"
    assert slow.settled == pytest.approx(at(START).settled)


def test_let_go_it_turns_too_pale_first_and_darkens_after():
    let_go = replace(START, release=True)
    out = at(let_go, 0)
    assert f"{out.extreme_c:.0f}" == "2" and f"{out.extreme:.1f}" == "0.3" and f"{out.settled:.1f}" == "0.7"
    assert at(let_go, engine.REST_S).denser > out.denser


@pytest.mark.parametrize("setup", CORNERS)
def test_the_gas_first_goes_too_far_and_then_comes_back_at_every_corner(setup):
    end = at(setup, engine.REST_S)
    if setup.release:
        assert end.extreme < end.settled < 1 and end.extreme_c < setup.wall_c
    else:
        assert end.extreme > end.settled > 1 and end.extreme_c > setup.wall_c
    # Within a twentieth of where it is going when the run ends.
    assert end.denser == pytest.approx(end.settled, rel=0.05)


def test_the_reaction_catches_up_in_two_microseconds_and_the_paling_takes_seconds():
    assert f"{at(START).catching_up_s * 1e6:.1f}" == "2.1"
    # Nowhere on the sliders as much as a ten-thousandth of a second, not even in the cold of a quick letting go.
    assert all(at(s, after).catching_up_s < 1e-4 for s in CORNERS for after in (0, engine.REST_S))
    # Carrington behind his shock waves: 8.3e4 a second, so half the pairs fall apart in 8 µs.
    assert f"{math.log(2) / 8.3e4 * 1e6:.0f}" == "8"
    # At his 0.055 mol/L Lindemann's formula gives about twice that rate.
    low = engine.JOIN_LOW * 55 * engine.AVOGADRO * 1e-6
    k_per_cm3 = engine.constant_bar(298.15) * engine.BAR / (engine.GAS * 298.15) * engine.AVOGADRO * 1e-6
    apart = low * engine.JOIN_HIGH / (low + engine.JOIN_HIGH) * k_per_cm3
    assert 1.8 < apart / 8.3e4 < 2


def _energy(kelvin: float, volume: float) -> float:
    single, pair = (x * volume for x in engine.mixture(kelvin, engine.UNITS / volume))
    warmth = engine.CP_SINGLE * (kelvin - 298.15)
    return (
        engine.NITROGEN * engine.CV_NITROGEN * kelvin
        + single * (engine.H_SINGLE + warmth - engine.GAS * kelvin)
        + pair * (engine.H_PAIR + 2 * warmth - engine.GAS * kelvin)
    )


@pytest.mark.parametrize("setup", [START, replace(START, release=True), engine.Setup(0.4, 1.0, 80.0)])
def test_work_done_less_heat_given_away_is_the_gain_in_energy(setup):
    run = shift_course(setup)
    volumes = [engine.volume_at(setup, t) for t in run.times]
    added = 0.0
    for (t0, k0), (t1, k1) in itertools.pairwise(zip(run.times, run.kelvins, strict=True)):
        v0, v1 = engine.volume_at(setup, t0), engine.volume_at(setup, t1)
        p0, p1 = (shift_figures(replace(setup, seconds=t), run).bar * engine.BAR for t in (t0, t1))
        added -= (p0 + p1) / 2 * (v1 - v0)
        added -= engine.LOSS * ((k0 + k1) / 2 - setup.wall_c - engine.ICE_K) * (t1 - t0)
    gained = _energy(run.kelvins[-1], volumes[-1]) - _energy(run.kelvins[0], volumes[0])
    assert gained == pytest.approx(added, rel=2e-3)


def test_nothing_turns_liquid_anywhere_on_the_sliders():
    # Liquid N₂O₄ against its vapour, JANAF tables N-030 and N-032: 28.643 kJ/mol and 95.178 J/(mol·K).
    for setup in CORNERS:
        run = shift_course(setup)
        for t, kelvin in zip(run.times, run.kelvins, strict=True):
            pair = engine.mixture(kelvin, engine.UNITS / engine.volume_at(setup, t))[1]
            most = math.exp(-28_643 / (engine.GAS * kelvin) + 95.178 / engine.GAS)
            assert pair * engine.GAS * kelvin / engine.BAR < most, (setup, t)


def test_a_pair_s_heat_capacity_by_the_tables_is_4_5_per_cent_above_two_singles():
    ratio = 77.256 / (2 * engine.CP_SINGLE)
    assert ratio == pytest.approx(1.045, abs=0.001)
    # And the constant at 127 °C is 2 % off the tables'.
    assert engine.constant_bar(400.0) / 10 ** (2 * -7.517 + 16.742) == pytest.approx(1.024, abs=0.002)


def test_seen_from_the_side_it_ends_darker_and_seen_from_the_end_paler_than_before():
    before, pressed, end = at(START), at(START, 0), at(START, engine.REST_S)
    side = [sum(engine.colour_through(f.single, engine.WIDE_CM)) for f in (before, pressed, end)]
    assert side[1] < side[2] < side[0]
    through = [sum(engine.colour_through(f.single, engine.LONG_CM * f.volume)) for f in (before, pressed, end)]
    assert through[1] < through[0] < through[2]


def test_the_gas_is_orange_brown_and_no_gas_is_clear():
    red, green, blue = engine.colour_through(at(START).single, engine.WIDE_CM)
    assert red > green > blue == 0
    assert engine.colour_through(0.0, 3.0) == pytest.approx((1, 1, 1))
    assert [round(100 * at(START, after).green) for after in (0, engine.REST_S)] == [5, 19]
    assert round(100 * at(START).green) == 34


def test_only_the_tube_s_range_is_allowed():
    for bad in (
        {"volume": 0.39},
        {"volume": 0.91},
        {"press_s": 0.1},
        {"press_s": 11.0},
        {"wall_c": 14.0},
        {"wall_c": 81.0},
        {"seconds": -0.1},
        {"seconds": 10.3},
        {"seconds": math.nan},
    ):
        with pytest.raises(ValueError):
            engine.Setup(**bad)


def test_its_checks_hold():
    checks = results("lechatelier")
    assert [c.key for c in checks] == ["nist", "hot", "textbook", "settled", "green", "soon"]
    for c in checks:
        assert c.deviation <= c.tolerance, c.key
