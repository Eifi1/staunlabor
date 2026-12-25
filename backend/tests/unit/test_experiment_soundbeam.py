"""Sound that takes aim: the engine against the figures its page states.

Every figure in the page's catalogue sentences is asserted here: the seat that hears next to
nothing and then everything; the 248 microseconds; the beam's edges, an octave up and down;
the second beam; the side beams; the chains of arrows; the refusals; and the six checks.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import speaker_array as m

pytestmark = pytest.mark.unit

START = m.Setup()
AIMED = m.aimed(START)


def _summed(setup: m.Setup, deg: float, away_m: float) -> float:
    """The waves themselves, each on its own way from its loudspeaker to a place ``away_m`` off, added up."""
    x, y = away_m * math.sin(math.radians(deg)), away_m * math.cos(math.radians(deg))
    total = 0j
    for n in range(setup.speakers):
        place = (n - (setup.speakers - 1) / 2) * setup.spacing_cm / 100
        way = math.hypot(x - place, y)
        total += cmath.exp(-2j * math.pi * setup.tone_hz * (n * setup.delay_us * 1e-6 + way / m.SOUND_M_S))
    return abs(total) / setup.speakers


def test_all_in_step_the_tone_goes_straight_ahead_and_the_seat_hears_40_db_less():
    f = m.figures(START)
    assert f.wave_cm == pytest.approx(34.3) and f.aim_deg == 0 and f.beams_deg == (0,)
    assert f.seat_share == pytest.approx(0.01, abs=5e-4) and f.seat_db == pytest.approx(-40, abs=0.5)
    # Quieter there than one loudspeaker alone, by 22 dB.
    assert f.gain_db == pytest.approx(-22, abs=0.5)


def test_248_microseconds_from_one_to_the_next_send_it_to_the_seat_at_30_degrees():
    assert AIMED.delay_us == pytest.approx(248, abs=0.5)
    f = m.figures(AIMED)
    assert f.aim_deg == pytest.approx(30) and f.beams_deg == pytest.approx((30,))
    assert f.last_ms == pytest.approx(1.7, abs=0.05)
    assert f.seat_share == pytest.approx(1) and f.gain_db == pytest.approx(18, abs=0.1)
    # The shorter way: 8.5 cm.
    assert m.SOUND_M_S * AIMED.delay_us * 1e-6 == pytest.approx(0.085)


def test_the_formula_is_what_the_waves_add_up_to_far_away():
    for setup in (START, AIMED, m.Setup(5, 30.0, 3500.0, -400.0), m.Setup(12, 8.0, 700.0, 100.0), m.Setup(2)):
        for deg in (-90, -71, -30, -3, 0, 12, 30, 55, 90):
            assert m.share(setup, deg) == pytest.approx(_summed(setup, deg, 1e6), abs=1e-4), (setup, deg)


def test_the_direction_does_not_depend_on_the_tone():
    for tone in (100, 440, 1000, 3500):
        assert m.figures(replace(AIMED, tone_hz=tone)).aim_deg == pytest.approx(30)


def test_the_longer_the_row_against_the_wave_the_narrower_the_beam():
    assert m.figures(START).right_deg == pytest.approx(14.6, abs=0.05)
    assert m.figures(replace(START, tone_hz=2000)).right_deg == pytest.approx(7.2, abs=0.05)
    assert m.figures(replace(START, tone_hz=500)).right_deg == pytest.approx(30, abs=0.5)
    # The edges are silent, and so are as many directions as are counted.
    for setup in (START, AIMED, replace(START, tone_hz=2000), m.Setup(5, 30.0, 3500.0, -400.0)):
        f = m.figures(setup)
        for edge in (f.left_deg, f.right_deg):
            assert edge is None or m.share(setup, edge) < 1e-9
        steps = [m.share(setup, d / 100) for d in range(-9000, 9001)]
        dips = sum(b < 0.02 and b < a and b <= c for a, b, c in zip(steps, steps[1:], steps[2:], strict=False))
        assert dips == f.silences, setup


def test_a_tone_too_low_for_the_row_goes_everywhere():
    low = m.figures(replace(START, tone_hz=200))
    assert low.silences == 0 and low.side_db is None and low.left_deg is None and low.right_deg is None
    # At the seat only 2 dB less than ahead.
    assert low.seat_db == pytest.approx(-2.3, abs=0.05)
    assert m.figures(replace(START, tone_hz=252)).silences == 0
    assert m.figures(replace(START, tone_hz=253)).silences == 2
    # Three metres of row (12 times 25 cm): silent directions from 114 Hz up.
    assert pytest.approx(114, abs=0.5) == 343 / 3
    assert m.figures(m.Setup(12, 25.0, 114.0)).silences == 0 and m.figures(m.Setup(12, 25.0, 115.0)).silences == 2


def test_too_far_apart_for_the_tone_the_row_has_a_second_beam():
    f = m.figures(replace(AIMED, tone_hz=2000))
    assert f.beams_deg == pytest.approx((-30.6, 30), abs=0.05)
    # Less than half a wave apart there is never a second one, whatever the delay; past the way to the neighbour, none.
    for delay in range(-900, 901, 20):
        for spacing, tone in ((17.0, 1000.0), (17.0, 500.0), (5.0, 3400.0), (30.0, 570.0)):
            f = m.figures(m.Setup(spacing_cm=spacing, tone_hz=tone, delay_us=float(delay)))
            assert spacing < f.wave_cm / 2 and len(f.beams_deg) <= 1
    assert m.figures(m.Setup(spacing_cm=17.0, tone_hz=1000.0, delay_us=500.0)).beams_deg == ()


def test_a_delay_longer_than_the_way_to_the_neighbour_aims_nowhere():
    # 17 cm take sound 496 microseconds.
    assert pytest.approx(496, abs=0.5) == 1e6 * 0.17 / m.SOUND_M_S
    late = m.figures(replace(START, delay_us=600.0, tone_hz=500.0))
    assert late.aim_deg is None and late.beams_deg == () and late.left_deg is None
    # At a higher tone a whole swing later fits again: a beam to the other side.
    assert m.figures(replace(START, delay_us=900.0)).beams_deg == pytest.approx((-11.6,), abs=0.05)


def test_the_strongest_side_beam_has_a_quarter_of_the_pressure():
    f = m.figures(START)
    assert f.side_db == pytest.approx(-12.8, abs=0.05) and 10 ** (f.side_db / 20) == pytest.approx(0.23, abs=0.005)
    beside = max(m.share(START, d / 100) for d in range(1470, 9000))
    assert 20 * math.log10(beside) == pytest.approx(f.side_db, abs=1e-3)
    assert m.figures(m.Setup(speakers=2, tone_hz=3500)).side_db is None
    # Half the pressure is 6 dB less.
    assert 20 * math.log10(0.5) == pytest.approx(-6, abs=0.05)


def test_the_arrows_stretch_out_bend_and_close():
    # The trick's three directions: straight ahead, 7.2 and 14.6 degrees beside it.
    turns = [360 * 0.17 * math.sin(math.radians(deg)) / 0.343 for deg in (7.24, 14.61)]
    assert turns == pytest.approx([22.5, 45], abs=0.05)
    assert 8 * m.share(START, 0) == 8
    assert 8 * m.share(START, 7.24) == pytest.approx(5.1, abs=0.05)
    assert 8 * m.share(START, 14.608083) == pytest.approx(0, abs=1e-5)


def test_refuses_what_lies_outside_its_bounds():
    for change in (
        {"speakers": 1},
        {"speakers": 13},
        {"speakers": 2.5},
        {"spacing_cm": 4},
        {"spacing_cm": math.nan},
        {"tone_hz": 99},
        {"tone_hz": 3501},
        {"delay_us": 901},
        {"seat_deg": -81},
    ):
        with pytest.raises(ValueError):
            m.Setup(**change)  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        m.share(START, 91)


def test_every_check_holds():
    found = {r.key: r for r in results("soundbeam")}
    assert set(found) == {"radar", "second", "direction", "silence", "sidebeam", "eight"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["second"].expected == pytest.approx(-1.4, abs=0.05)
    assert found["direction"].expected == pytest.approx(30) and found["silence"].expected == pytest.approx(
        14.48, abs=0.01
    )
    assert found["sidebeam"].measured == pytest.approx(-12.8, abs=0.01)
    assert found["eight"].expected == pytest.approx(18.06, abs=0.01)
