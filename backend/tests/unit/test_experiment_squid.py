"""Current without a voltage: the engine (``squid_ring.py``) against the figures its page states, the phase's own equation worked
out step by step, and the checks."""

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import squid as checks
from staunlabor.domain.experiments import squid_ring as e

PAGE = e.Ring()
#: The trick's ring: twice what one gap carries, a square millimetre, half a nanotesla.
TRICK = e.Ring(field_nt=0.5, area_mm2=1.0, bias_ua=20.0)
#: What the texts name from the sources: a magnetometer's noise with a coil of 1 cm² (Granata and Vettoliere), fT in a hertz of
#: bandwidth, and the brain's alpha rhythm (Wikipedia, "Magnetoencephalography"), fT; the Earth's field, nT, least and most.
NOISE_FT = 1.0
ALPHA_FT = 1000.0
EARTH_NT = (30_000.0, 60_000.0)


def test_the_page_starts_with_a_current_and_no_voltage():
    f = e.figures(PAGE)
    assert (PAGE.field_nt, PAGE.area_mm2, PAGE.bias_ua) == (0.3, 1.0, 15.0)
    assert f.voltage_uv == f.frequency_ghz == f.step_uv == 0.0
    # The page rounds it down: 17.9.
    assert f"{f.critical_ua:.2f}" == "17.96" and f"{f.quanta:.2f}" == "0.15"
    assert f"{f.left_ua:.1f} {f.right_ua:.1f}" == "9.9 5.1"


def test_a_fifth_of_a_nanotesla_more_and_the_voltage_is_there():
    f = e.figures(replace(PAGE, field_nt=0.5))
    assert f"{f.critical_ua:.1f} {f.voltage_uv:.2f}" == "14.5 5.75"
    # Four times a millionth of the Earth's field from the start.
    assert pytest.approx(0.2) == 4 * e.MILLIONTH_NT
    assert e.voltage_uv(PAGE, 0.45) == 0 < e.voltage_uv(PAGE, 0.5)


def test_a_millionth_of_the_earth_s_field_moves_the_voltage_by_1_6_microvolts():
    f = e.figures(TRICK)
    assert pytest.approx(50_000 / 1e6) == e.MILLIONTH_NT and EARTH_NT[0] < 50_000 < EARTH_NT[1]
    assert f"{f.voltage_uv:.1f}" == "20.7" and f"{e.voltage_uv(TRICK, 0.55):.1f}" == "22.3"
    assert f"{f.step_uv:.1f}" == "1.6"
    # The field at the start is more than a hundred thousand times weaker than the Earth's.
    assert 50_000 / PAGE.field_nt > 100_000
    # A forty-first of a flux quantum.
    assert round(f.quantum_nt / e.MILLIONTH_NT) == 41
    assert f"{f.quantum_nt:.2f}" == "2.07"


def test_what_a_real_device_does_beyond_that():
    millionth_ft = e.MILLIONTH_NT * 1e6
    assert millionth_ft / NOISE_FT == pytest.approx(50_000)
    assert millionth_ft / ALPHA_FT == pytest.approx(50)


def test_the_earth_s_whole_field_is_24_000_quanta_and_whole_quanta_change_nothing():
    q = e.figures(TRICK).quantum_nt
    assert round(50_000 / q, -3) == 24_000
    for n in (1, 2):
        assert e.critical_ua(TRICK, 0.3 + n * q) == pytest.approx(e.critical_ua(TRICK, 0.3), rel=1e-12)
        assert e.voltage_uv(TRICK, 0.3 + n * q) == pytest.approx(e.voltage_uv(TRICK, 0.3), rel=1e-12)


def test_at_half_a_quantum_the_two_currents_cancel():
    half = e.figures(TRICK).quantum_nt / 2
    assert f"{half:.2f}" == "1.03"
    assert e.critical_ua(TRICK, 0.0) == 20.0 and e.critical_ua(TRICK, half) == pytest.approx(0.0, abs=1e-12)
    assert e.voltage_uv(TRICK, half) == pytest.approx(30.0) and e.voltage_uv(TRICK, 0.0) == 0.0


def test_the_critical_current_is_the_most_the_two_gaps_add_up_to():
    for field in (0.0, 0.3, 0.9, 1.2, 2.5, 4.9):
        apart = 2 * math.pi * field / e.quantum_nt(PAGE)
        most = max(
            e.GAP_UA * (math.sin(k / 5000 * math.tau + apart) + math.sin(k / 5000 * math.tau)) for k in range(5000)
        )
        assert e.critical_ua(PAGE, field) == pytest.approx(most, rel=1e-6, abs=1e-6)


def test_the_gaps_carry_what_is_sent_and_neither_more_than_its_own():
    for field in (0.0, 0.1, 0.3, 0.45, 0.5, 1.0, 1.7, 2.0, 3.9):
        f = e.figures(replace(PAGE, field_nt=field))
        assert f.left_ua + f.right_ua == pytest.approx(15.0)
        assert max(abs(f.left_ua), abs(f.right_ua)) <= e.GAP_UA + 1e-9
    # The current in the ring turns round past half a quantum.
    weak = replace(PAGE, bias_ua=1.0, area_mm2=1.0)
    before, after = (e.figures(replace(weak, field_nt=b)) for b in (0.9, 1.15))
    assert before.left_ua > before.right_ua and after.left_ua < after.right_ua
    assert before.right_ua < 0 < before.left_ua


def test_the_mean_voltage_is_what_the_phase_s_own_equation_gives():
    """dφ/dt = (2π/Φ₀)·(R/2)·(I − I_c sin φ): the time of one turn, summed over the angle, gives the frequency."""
    for field, bias in ((0.5, 15.0), (0.5, 20.0), (1.0, 5.0), (0.1, 40.0)):
        r = e.Ring(field, 1.0, bias)
        most, steps = e.critical_ua(r, field), 200_000
        turn = sum(1 / (bias - most * math.sin((k + 0.5) / steps * math.tau)) for k in range(steps)) * math.tau / steps
        # One turn of the phase is one flux quantum of voltage times time, so V = Φ₀/T.
        mean = math.tau * e.SHUNT_OHM / 2 / turn
        assert mean == pytest.approx(e.voltage_uv(r, field), rel=1e-9)
        f = e.figures(r)
        assert f.frequency_ghz == pytest.approx(f.voltage_uv * 0.48359784841698, rel=1e-12)


def test_a_microvolt_is_half_a_gigahertz_and_30_are_14_5():
    assert f"{1e-6 / e.FLUX_QUANTUM_WB / 1e6:.1f}" == "483.6"
    assert f"{30e-6 / e.FLUX_QUANTUM_WB / 1e9:.1f}" == "14.5"
    assert pytest.approx(30.0) == e.GAP_UA * e.SHUNT_OHM


def test_a_bare_ring_a_millimetre_across_would_drown_in_its_own_flux():
    """L of a loop is about μ₀ times its size; 2·L·I₀ is then some ten flux quanta, where the model wants far less than one."""
    inductance = 4e-7 * math.pi * 1e-3
    assert 10 < 2 * inductance * e.GAP_UA * 1e-6 / e.FLUX_QUANTUM_WB < 15


def test_the_engine_refuses_what_makes_no_sense():
    for bad in (
        {"field_nt": -0.1},
        {"field_nt": 5.1},
        {"area_mm2": 0.0},
        {"area_mm2": math.nan},
        {"bias_ua": 0.5},
        {"bias_ua": 41.0},
    ):
        with pytest.raises(ValueError):
            e.Ring(**bad)


def test_the_checks_hold_and_say_what_their_words_say():
    found = {c.key: (c.expected(), c.measured(), c.tolerance, c.derived) for c in checks.CASES}
    for expected, measured, tolerance, _ in found.values():
        assert abs(measured - expected) <= tolerance * abs(expected)
    assert [k for k, row in found.items() if row[3]] == ["millionth", "circling"]
    assert f"{found['quarter'][1]:.2f}" == "14.14" and f"{found['frequency'][1]:.2f}" == "14.51"
    assert f"{found['millionth'][1]:.2f}" == "1.59"


def test_the_checks_are_in_the_catalogue():
    assert [r.key for r in results("squid")] == ["quantum", "quarter", "swing", "frequency", "millionth", "circling"]
