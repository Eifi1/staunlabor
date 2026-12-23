"""The colour comes from the size (``quantum_dots.py``): every figure the page
``quantumdot`` states, the engine's rules at their ends, and what the sources measured."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.experiments import quantum_dots as q

#: The slider's ends on the page, nm.
PAGE = (2.0, 7.5)


def shown(size_nm: float) -> q.QuantumdotFigures:
    return q.figures(q.Grain(size_nm))


def test_the_page_starts_with_the_smallest_vial_which_glows_blue():
    start = q.Grain()
    assert start.size_nm == 2.2
    f = q.figures(start)
    assert f.colour == "blue"
    assert f.wavelength_nm == pytest.approx(483.3, abs=0.05)
    assert f.quantum_ev == pytest.approx(2.57, abs=0.005)


def test_the_colours_run_from_blue_through_green_yellow_and_orange_to_red():
    names = [shown(2 + k / 20).colour for k in range(111)]
    assert list(dict.fromkeys(names)) == ["blue", "green", "yellow", "orange", "red"]
    assert [round(shown(size).wavelength_nm) for size in PAGE] == [457, 647]
    assert shown(6.95).quantum_ev == pytest.approx(1.94, abs=0.005)


def test_the_larger_the_grain_the_longer_the_wave():
    waves = [q.measured_nm(1.6 + k / 20) for k in range(169)]
    assert waves == sorted(waves) and len(set(waves)) == len(waves)
    sizes = [q.measured_size_nm(w) for w in range(400, 681)]
    assert sizes == sorted(sizes) and sizes[0] < q.LEAST_SIZE and sizes[-1] > q.MOST_SIZE


def test_the_curve_turned_round_gives_the_size_back():
    for size in (1.6, 2.2, 3.25, 7.5, 10.0):
        assert q.measured_size_nm(q.measured_nm(size)) == pytest.approx(size, rel=1e-12)


def test_every_vial_of_the_catalogue_has_the_curves_colour_within_its_ten_nanometres():
    assert len(q.CATALOGUE) == 6
    names = []
    for nm, least, most in q.CATALOGUE:
        assert abs(q.measured_nm((least + most) / 2) - nm) < 10
        assert least - 0.05 <= q.measured_size_nm(nm) <= most + 0.05
        names.append(q.colour_of(nm))
    assert names == ["blue", "green", "green", "orange", "orange", "red"]


def test_the_three_samples_of_2007_lie_on_the_curve_within_the_microscopes_spread():
    assert len(q.SAMPLES) == 3 and q.SAMPLE_SPREAD == 0.2
    for size, swallowed, _ in q.SAMPLES:
        assert abs(q.measured_size_nm(swallowed) - size) < q.SAMPLE_SPREAD
    assert [sent - swallowed for _, swallowed, sent in q.SAMPLES] == [10, 16, 35]


def test_half_as_wide_a_box_costs_four_times_the_energy_and_the_nth_level_n_squared():
    assert q.level_ev(1.0, 0.5) == pytest.approx(4 * q.level_ev(1.0, 1.0))
    assert q.level_ev(1.0, 1.0, 3) == pytest.approx(9 * q.level_ev(1.0, 1.0))


def test_the_round_wave_is_one_in_the_middle_and_naught_at_the_wall():
    for n in (1, 2, 3):
        assert q.wave(0.0, n) == 1.0
        assert q.wave(1.0, n) == pytest.approx(0.0, abs=1e-15)
        assert q.wave(-0.3, n) == q.wave(0.3, n)


def test_the_round_wave_has_the_energy_of_a_box_as_long_as_the_radius():
    # (r·ψ)'' = −k²·(r·ψ) with k = π/R: E = ħ²k²/(2m), worked by differences.
    radius, step = 1.1, 1e-4
    u = [r * q.wave(r / radius) for r in (0.5 - step, 0.5, 0.5 + step)]
    k2 = -(u[0] - 2 * u[1] + u[2]) / step**2 / u[1] * 1e18
    energy = (q.PLANCK_J_S / (2 * math.pi)) ** 2 * k2 / (2 * q.ELECTRON_SHARE * q.ELECTRON_KG) / q.CHARGE_C
    assert energy == pytest.approx(q.level_ev(q.ELECTRON_SHARE, radius), rel=1e-5)


def test_the_box_is_the_gap_and_both_levels_less_the_pull():
    f = shown(5.0)
    assert f.box_ev == pytest.approx(q.GAP_EV + f.electron_ev + f.hole_ev - f.pull_ev)
    assert (round(f.electron_ev, 3), round(f.hole_ev, 3), round(f.pull_ev, 3)) == (0.463, 0.134, 0.098)
    assert round(f.box_ev, 2) == 2.24 and round(f.quantum_ev, 2) == 2.04


def test_the_box_nearly_hits_large_grains_and_overshoots_small_ones():
    assert shown(7.0).over_ev == pytest.approx(0.04, abs=0.005)
    small = shown(2.5)
    assert (round(small.box_ev, 2), round(small.quantum_ev, 2)) == (3.93, 2.41)
    assert small.box_nm < 380 and small.colour == "green"
    assert shown(3.0).over_ev == pytest.approx(0.97, abs=0.005)
    assert shown(2.0).over_ev == pytest.approx(2.5, abs=0.02)
    over = [shown(2 + k / 20).over_ev for k in range(111)]
    assert over == sorted(over, reverse=True) and over[-1] > 0


def test_the_status_calls_the_box_nearly_right_from_six_nanometres_on():
    assert shown(5.8).over_ev > 0.1 > shown(6.0).over_ev


def test_the_large_crystals_gap_is_a_very_dark_red():
    assert q.quantum_ev(q.GAP_EV) == pytest.approx(713, abs=0.5)
    # The same rule both ways.
    assert q.quantum_ev(q.quantum_ev(560.0)) == pytest.approx(560.0)


def test_the_box_takes_the_crystals_numbers_the_text_names():
    assert (q.GAP_EV, q.ELECTRON_SHARE, q.HOLE_SHARE, q.SCREENING) == (1.74, 0.13, 0.45, 10.6)
    assert q.DENSITY_G_CM3 == 5.81 and round((q.CADMIUM_G + q.SELENIUM_G) / 1000, 4) == 0.1914


def test_a_grain_has_some_hundred_to_some_thousand_atoms():
    assert round(shown(2.0).atoms, -1) == 150 and round(shown(7.5).atoms, -2) == 8100
    assert round(shown(5.0).atoms) == 2393


def test_a_colour_has_a_name_at_every_wavelength():
    assert [q.colour_of(nm) for nm in (405, 444.9, 445, 565, 585, 615, 800)] == [
        "violet",
        "violet",
        "blue",
        "yellow",
        "orange",
        "red",
        "red",
    ]


@pytest.mark.parametrize("size", [1.5, 10.1, math.nan])
def test_a_grain_out_of_bounds_is_refused(size):
    with pytest.raises(ValueError, match=r"a grain is 1\.6 to 10 nm across"):
        q.Grain(size)


def test_the_curve_beyond_its_ends_and_a_level_nought_are_refused():
    with pytest.raises(ValueError, match="400 to 680"):
        q.measured_size_nm(399.0)
    with pytest.raises(ValueError, match="from one"):
        q.level_ev(1.0, 1.0, 0)
