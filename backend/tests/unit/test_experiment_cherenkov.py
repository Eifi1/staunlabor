"""The blue glow's engine against the physics its page states.

Every figure in the page's sentences is asserted here: light's 75 % in water and
the 94.1 % of an electron of 1 MeV; its cone of 37° and the 178 visible photons on
each centimetre; the threshold of 0.264 MeV, 0.175 and 0.079 at an index of 1.5 and 2; the widest
angle of 41.2° in water; blue three times as strong as red, and violet five times;
the pale blue; Cherenkov's 200 to 300 photons, his two speeds, what they give in
water and what he read there; the waves that agree along the cone and nowhere for a slow electron; the
refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cherenkov_figures, colour
from staunlabor.domain.experiments import cherenkov_light as engine

pytestmark = pytest.mark.unit

START = engine.Setup()
#: The lecture's Fig. 4, water: the electrons' effective speeds and the angles read off, degrees.
HIS_WATER = 1.3371
HIS_READINGS = {0.869: 33.5, 0.847: 28.0}


def test_an_electron_of_1_mev_outruns_light_in_water_and_not_in_empty_space():
    assert engine.Setup(1.0, 1.33, 0.0) == START
    f = cherenkov_figures(START)
    assert f"{100 * f.beta:.1f}" == "94.1" and f"{100 * f.light:.0f}" == "75"
    assert f.light < f.beta < 1
    assert f"{f.lead:.2f}" == "1.25"
    assert f"{f.angle_deg:.0f}" == "37" and f"{f.photons_cm:.0f}" == "178"


@pytest.mark.parametrize(("index", "threshold"), [(1.33, "0.264"), (1.5, "0.175"), (2.0, "0.079")])
def test_the_slower_the_light_the_less_energy_it_takes_to_outrun_it(index, threshold):
    limit = cherenkov_figures(engine.Setup(index=index)).threshold_mev
    assert f"{limit:.3f}" == threshold
    above = cherenkov_figures(engine.Setup(limit * 1.0001, index))
    below = cherenkov_figures(engine.Setup(limit * 0.9999, index))
    assert above.angle_deg is not None and above.photons_cm > 0
    assert below.angle_deg is None and below.photons_cm == 0 and below.lead < 1


def test_no_energy_the_page_offers_brings_the_electron_to_light_s_speed_in_empty_space():
    betas = [cherenkov_figures(engine.Setup(energy)).beta for energy in (0.05, 0.264, 1.0, 5.0)]
    assert betas == sorted(betas) and betas[-1] < 1
    assert f"{100 * betas[-1]:.1f}" == "99.6"


def test_in_water_the_angle_grows_towards_41_degrees():
    angles = [cherenkov_figures(engine.Setup(energy)).angle_deg for energy in (0.3, 0.5, 1.0, 2.0, 5.0)]
    assert angles == sorted(angles)
    assert f"{math.degrees(math.acos(1 / engine.WATER)):.1f}" == "41.2"
    assert angles[-1] < 41.2


def test_at_an_index_of_1_5_the_photons_are_within_the_lecture_s_200_to_300_a_centimetre():
    f = cherenkov_figures(engine.Setup(5.0, 1.5))
    assert f.beta > 0.995 and f"{f.photons_cm:.0f}" == "271" and 200 < f.photons_cm < 300


def test_the_lecture_s_speeds_give_31_and_28_degrees_in_water_where_he_read_33_5_and_28():
    for beta, degrees, read in ((0.869, "31", "33.5"), (0.847, "28", "28.0")):
        energy = engine.ELECTRON_MEV * (1 / math.sqrt(1 - beta**2) - 1)
        f = cherenkov_figures(engine.Setup(energy, HIS_WATER))
        assert f.beta == pytest.approx(beta, rel=1e-12)
        assert f"{f.angle_deg:.0f}" == degrees and f"{HIS_READINGS[beta]:.1f}" == read
    # The faster group's reading lies three degrees above the formula, the slower one's on it.
    formula = {beta: math.degrees(math.acos(1 / (beta * HIS_WATER))) for beta in HIS_READINGS}
    assert f"{HIS_READINGS[0.869] - formula[0.869]:.0f}" == "3"
    assert HIS_READINGS[0.847] == pytest.approx(formula[0.847], abs=0.05)


def test_the_step_of_the_lecture_s_case_gives_the_tangent_the_page_writes():
    assert f"{0.869 * 1.3371:.4f}" == "1.1619"
    assert f"{math.sqrt((0.869 * 1.3371) ** 2 - 1):.3f}" == "0.592"
    assert f"{engine.ELECTRON_MEV:.3f}" == "0.511" and f"{1 / engine.ALPHA:.0f}" == "137"


def test_blue_is_three_times_as_strong_as_red_and_the_whole_is_a_pale_blue():
    assert f"{engine.power(450) / engine.power(650):.1f}" == "3.0"
    assert f"{engine.power(400) / engine.power(700):.1f}" == "5.4"
    seen = colour.tristimulus([engine.power(nm) for nm in colour.WAVELENGTHS_NM])
    red, green, blue = colour.on_screen(colour.linear_rgb(seen))
    assert red < green < blue == pytest.approx(1)
    assert red > 0.6


def test_every_wave_touches_the_cone_behind_a_fast_electron():
    setup = engine.Setup(passed=1.0)
    f = cherenkov_figures(setup)
    waves = engine.fronts(setup)
    assert len(waves) == engine.FRONTS
    half = math.radians(90 - f.angle_deg)
    for centre, radius in waves:
        # The distance from the wave's centre to the cone's edge is its radius.
        assert (f.beta - centre) * math.sin(half) == pytest.approx(radius, rel=1e-12)


def test_the_waves_of_a_slow_electron_run_ahead_of_it_and_never_cross():
    setup = engine.Setup(0.1, passed=1.0)
    f = cherenkov_figures(setup)
    waves = engine.fronts(setup)
    ahead = [centre + radius for centre, radius in waves]
    behind = [centre - radius for centre, radius in waves]
    assert ahead == sorted(ahead, reverse=True) and ahead[-1] > f.beta
    assert behind == sorted(behind)


def test_at_the_start_no_wave_has_set_off_and_half_way_half_of_them():
    assert engine.fronts(START) == []
    assert len(engine.fronts(engine.Setup(passed=0.5))) == engine.FRONTS / 2


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"energy_mev": 0.04}, "0.05 to 5 MeV"),
        ({"energy_mev": 5.1}, "0.05 to 5 MeV"),
        ({"energy_mev": math.nan}, "0.05 to 5 MeV"),
        ({"index": 1.2}, "1.3 to 2"),
        ({"index": 2.1}, "1.3 to 2"),
        ({"passed": -0.1}, "from 0 to 1"),
        ({"passed": 1.1}, "from 0 to 1"),
    ],
)
def test_a_setup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)


@pytest.mark.parametrize("nm", [0.0, -1.0, math.inf])
def test_a_wavelength_is_above_zero(nm):
    with pytest.raises(ValueError, match="above zero"):
        engine.power(nm)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("cherenkov")}
    assert list(by_key) == ["threshold", "table", "widest", "lecture", "photons", "blue"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['threshold'].measured:.3f}" == "0.264"
    assert f"{by_key['table'].measured:.3f}" == "0.289"
    assert f"{by_key['widest'].measured:.2f}" == "40.96"
    assert f"{by_key['lecture'].measured:.1f}" == "30.6"
    assert f"{by_key['lecture'].setting['energy_mev']:.2f}" == "0.52"
    assert f"{by_key['photons'].measured:.0f}" == "271"
    assert f"{by_key['blue'].measured:.2f}" == "3.01"
