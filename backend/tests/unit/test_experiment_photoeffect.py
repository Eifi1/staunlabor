"""Light knocks electrons out (``photoelectric.py``): every figure the page
``photoeffect`` states, the engine's rules at their ends, and what a source
measured, kept here as named constants."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.experiments import photoelectric as p

RED = p.Tube()
UV = p.Tube(wavelength_nm=p.UV_NM, power_mw=p.UV_MW)

#: Millikan 1916: his slope for sodium and "about 1 in 200 or 0.5 per cent" (p. 374).
MILLIKAN_SLOPE = 4.124e-15
MILLIKAN_SURE = 0.005
#: Measured between light and electron: less than this (Wikipedia, "Photoelectric effect").
MEASURED_WAIT_S = 1e-9
#: Sodium in Wikipedia's "Work function" table, eV.
SODIUM_ELSEWHERE_EV = 2.75
#: Rao and Dowell's guide, table 6.2: electrons a quantum at 266 nm in strong fields.
GUIDE_COPPER, GUIDE_MAGNESIUM = 0.014e-2, 0.62e-2


def _fresh_ev() -> float:
    """The work function of Millikan's freshly cut sodium, from the edge he found."""
    return p.quantum_ev(p.frequency_thz(p.MILLIKAN_EDGE_THZ))


def test_the_page_starts_with_a_bright_red_lamp_on_zinc_that_frees_nothing():
    shown = p.figures(RED)
    assert (RED.work_ev, RED.wavelength_nm, RED.power_mw, RED.brake_v) == (4.3, 650.0, 100.0, 0.0)
    assert not shown.frees
    assert shown.quantum_ev == pytest.approx(1.91, abs=0.005)
    assert (shown.stop_v, shown.speed_km_s, shown.freed_per_s, shown.current_a) == (0, 0, 0, 0)
    assert shown.quanta_per_s == pytest.approx(3.3e17, rel=0.01)
    # As much more light as the engine takes changes nothing.
    assert p.figures(replace(RED, power_mw=p.MOST_MW)).current_a == 0


def test_the_ultraviolet_lamp_a_hundred_thousand_times_weaker_frees_440_million_a_second():
    shown = p.figures(UV)
    assert pytest.approx(100_000) == RED.power_mw / UV.power_mw
    assert shown.frees
    assert shown.quantum_ev == pytest.approx(4.89, abs=0.005)
    assert shown.quanta_per_s == pytest.approx(1.3e12, rel=0.02)
    assert p.figures(RED).quanta_per_s / shown.quanta_per_s == pytest.approx(260_000, rel=0.02)
    assert 1 / shown.yield_share == pytest.approx(2900, rel=0.002)
    assert shown.freed_per_s == pytest.approx(440e6, rel=0.001)
    assert shown.current_a == pytest.approx(70.5e-12, rel=0.001)
    assert shown.stop_v == pytest.approx(0.59, abs=0.005)


def test_the_edges_lie_where_the_text_says():
    edges = {name: round(p.edge_nm(work)) for name, work in p.METALS.items()}
    assert edges == {"caesium": 590, "sodium": 544, "zinc": 288, "copper": 264}
    for work in p.METALS.values():
        edge = p.edge_nm(work)
        assert p.figures(p.Tube(work_ev=work, wavelength_nm=edge * 0.999)).frees
        assert not p.figures(p.Tube(work_ev=work, wavelength_nm=edge * 1.001)).frees


def test_more_light_of_one_colour_frees_more_electrons_but_none_faster():
    weak, strong = p.figures(UV), p.figures(replace(UV, power_mw=2 * p.UV_MW))
    assert strong.current_a == pytest.approx(2 * weak.current_a)
    assert (strong.stop_v, strong.speed_km_s) == (weak.stop_v, weak.speed_km_s)
    braked = [p.current_a(replace(tube, brake_v=weak.stop_v)) for tube in (UV, replace(UV, power_mw=100.0))]
    assert braked == [0, 0]


def test_a_braking_voltage_lets_less_through_until_nothing_arrives():
    volts = [0.0, 0.1, 0.3, 0.5, 0.58]
    currents = [p.current_a(replace(UV, brake_v=u)) for u in volts]
    assert currents == sorted(currents, reverse=True) and currents[-1] > 0
    assert p.current_a(replace(UV, brake_v=0.59)) == 0


def test_the_fastest_have_the_speed_of_their_energy():
    shown = p.figures(UV)
    joules = p.ELECTRON_KG * (shown.speed_km_s * 1000) ** 2 / 2
    assert joules / p.CHARGE_C == pytest.approx(shown.stop_v)
    # At the sliders' ends far below the speed of light, so without relativity.
    fastest = p.figures(p.Tube(work_ev=1.8, wavelength_nm=200.0))
    assert fastest.speed_km_s * 1000 < 0.005 * p.LIGHT_M_S


def test_at_most_every_fiftieth_quantum_frees_an_electron_within_the_sliders():
    assert p.figures(p.Tube(work_ev=1.8, wavelength_nm=200.0)).yield_share < 1 / 50
    assert p.yield_share(100.0) == 1.0


def test_the_steepness_is_the_same_for_every_metal_and_within_millikans_half_per_cent():
    h_over_e = p.PLANCK_J_S / p.CHARGE_C
    assert h_over_e == pytest.approx(4.136e-15, abs=5e-19)
    for work in p.METALS.values():
        rise = p.stop_v(work, 210.0) - p.stop_v(work, 250.0)
        slope = rise / ((p.frequency_thz(210.0) - p.frequency_thz(250.0)) * 1e12)
        assert slope == pytest.approx(h_over_e)
    assert abs(h_over_e - MILLIKAN_SLOPE) / MILLIKAN_SLOPE < MILLIKAN_SURE


def test_millikans_six_readings_lie_on_the_line_from_the_edge_he_found():
    off = [abs(p.millikan_v(v) - p.stop_v(_fresh_ev(), angstrom / 10)) for angstrom, v in p.MILLIKAN]
    assert len(off) == 6
    assert max(off) < 0.05
    assert p.MILLIKAN_CONTACT_V == 2.51


def test_sodium_has_three_work_functions():
    assert p.METALS["sodium"] == 2.28
    assert SODIUM_ELSEWHERE_EV == 2.75
    assert _fresh_ev() == pytest.approx(1.82, abs=0.005)


def test_an_even_wave_would_have_to_wait_for_hours_under_the_weak_lamp():
    weak, bright = p.figures(UV), p.figures(RED)
    assert weak.wave_wait_s / 3600 == pytest.approx(1.9, abs=0.05)
    assert bright.wave_wait_s == pytest.approx(0.07, abs=0.002)
    assert bright.wave_wait_s > 1e7 * MEASURED_WAIT_S


def test_the_lecture_gets_its_16_seconds_by_the_same_estimate():
    # 1 mW on 0.1 cm² is 10 mW on the page's square centimetre; 10 eV.
    assert p.wave_wait_s(10.0, 10.0) == pytest.approx(1.6, abs=0.01)


def test_the_yield_is_an_assumption_the_guides_metals_differ_by_far_more():
    assert p.YIELD_PER_EV2 == 0.001
    assert GUIDE_MAGNESIUM / GUIDE_COPPER > 40


def test_the_drawn_electrons_cross_or_turn_back_as_their_energy_says():
    assert p.flight(1.0, 0.0) == pytest.approx(1.0)
    for energy, brake in ((1.0, 0.0), (1.0, 0.4), (0.5, 0.5)):
        assert p.place(energy, brake, p.flight(energy, brake)) == pytest.approx(1.0)
    back = p.flight(0.2, 1.0)
    assert p.place(0.2, 1.0, back) == pytest.approx(0.0, abs=1e-12)
    assert p.place(0.2, 1.0, back / 2) == pytest.approx(0.2)


def test_the_drawn_energies_are_spread_as_the_current_asks():
    most, brake = 0.587, 0.2
    above = sum(p.leaves_with_ev(most, (k + 0.5) / 10_000) > brake for k in range(10_000)) / 10_000
    assert above == pytest.approx((1 - brake / most) ** 2, abs=2e-4)
    assert (p.leaves_with_ev(most, 0.0), p.leaves_with_ev(most, 1.0)) == (most, 0.0)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"work_ev": 0.9}, "work function"),
        ({"work_ev": math.nan}, "work function"),
        ({"wavelength_nm": 99.0}, "wavelength"),
        ({"power_mw": 0.0}, "power"),
        ({"brake_v": -0.1}, "braking voltage"),
        ({"brake_v": 21.0}, "braking voltage"),
    ],
)
def test_a_tube_out_of_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        replace(RED, **change)


def test_an_electron_without_energy_or_a_chance_beyond_one_is_refused():
    with pytest.raises(ValueError, match="energy"):
        p.flight(0.0, 1.0)
    with pytest.raises(ValueError, match="chance"):
        p.leaves_with_ev(1.0, 1.1)
