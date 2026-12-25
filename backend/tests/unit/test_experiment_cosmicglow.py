"""The engine of the oldest light against the physics its page states.

Every figure in the page's sentences is asserted here: 2968 K and 372 000 years at the start, 13.8 thousand million years and
411 photons today; 798 K at 3.7 times and 3.1 million years; 24 °C at ten times, after 15 million; the strongest wavelength's
way from 0.98 µm to 1.06 mm; 9.32 K in the far cloud; the radiation's 0.009 and 24 per cent; and the 43 measured points. The
refusals follow, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import cosmicglow as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import blackbody_glow, cosmicglow_figures
from staunlabor.domain.experiments import cosmic_background as engine

pytestmark = pytest.mark.unit


def _at(stretch: float) -> engine.CosmicFigures:
    return cosmicglow_figures(engine.Look(stretch))


START, TODAY = _at(1.0), _at(engine.TODAY)


def test_at_the_start_the_sky_glows_a_little_hotter_than_a_filament():
    assert (f"{START.temperature_k:.0f}", START.era, START.light) == ("2968", "glowing", 1.0)
    assert blackbody_glow.BODIES["bulb"] < START.temperature_k < 1.2 * blackbody_glow.BODIES["bulb"]
    assert f"{START.age_yr / 1e3:.0f}" == "372"
    # Its strongest wavelength lies just beside the visible, and a part of it, a tenth, is visible.
    assert f"{START.peak_m * 1e6:.2f}" == "0.98" and START.peak_m * 1e9 > blackbody_glow.VISIBLE_TO_NM
    assert f"{blackbody_glow.visible_share(START.temperature_k):.1f}" == "0.1"


def test_today_the_glow_is_microwaves_of_2_73_kelvin_in_13_8_thousand_million_years():
    assert (f"{TODAY.temperature_k:.2f}", TODAY.era, TODAY.light) == ("2.73", "today", 0.0)
    assert f"{TODAY.age_yr / 1e9:.1f}" == "13.8"
    assert f"{TODAY.peak_m * 1e3:.2f}" == "1.06"
    assert (f"{START.photons_cm3 / 1e9:.0f}", f"{TODAY.photons_cm3:.0f}") == ("530", "411")


def test_the_glow_leaves_the_visible_at_3_7_times_after_3_1_million_years():
    stretch = engine.temperature_k(1.0) / blackbody_glow.DRAPER_K
    assert f"{stretch:.1f}" == "3.7" and f"{_at(stretch).age_yr / 1e6:.1f}" == "3.1"
    assert _at(stretch - 0.001).era == "glowing" and _at(stretch + 0.001).era == "infrared"
    assert _at(stretch - 0.001).light < 0.001 and _at(stretch + 0.001).light == 0.0
    lights = [_at(1 + 0.25 * k).light for k in range(11)]
    assert all(one > next_ for one, next_ in itertools.pairwise(lights))


def test_at_ten_times_the_universe_was_as_warm_as_a_room():
    ten = _at(10.0)
    assert f"{ten.temperature_k - 273.15:.0f}" == "24" and f"{ten.age_yr / 1e6:.0f}" == "15"


def test_microwaves_come_only_near_the_end():
    assert _at(1024.0).era == "infrared" and _at(1025.0).era == _at(1088.9).era == "microwave"


def test_a_volume_that_stays_the_same_holds_an_eighth_after_a_doubling():
    assert _at(2.0).photons_cm3 == pytest.approx(START.photons_cm3 / 8)
    assert _at(2.0).peak_m == pytest.approx(2 * START.peak_m)


def test_the_photon_count_is_planck_s_curve_summed():
    """``8π(kT/hc)³·∫x²/(eˣ − 1)dx``, summed here by Simpson's rule."""
    steps, end = 4000, 60.0
    h = end / steps
    total = sum((4 if k % 2 else 2) * (k * h) ** 2 / math.expm1(k * h) for k in range(1, steps)) * h / 3
    assert f"{total / 2:.3f}" == "1.202"
    t_k = engine.TODAY_K
    assert 8 * math.pi * (t_k / engine.C2) ** 3 * total * 1e-6 == pytest.approx(TODAY.photons_cm3, rel=1e-6)


def test_stretching_moves_the_hill_and_keeps_its_shape():
    for wave in (4e-7, 9.8e-7, 3e-6, 2e-5):
        now = engine.hill(wave, START.temperature_k)
        assert engine.hill(wave * engine.TODAY, TODAY.temperature_k) == pytest.approx(now, rel=1e-9)
    assert engine.hill(TODAY.peak_m, TODAY.temperature_k) == pytest.approx(1)
    assert engine.hill(1e-7, TODAY.temperature_k) == 0.0


def test_light_and_neutrinos_are_little_today_and_a_quarter_at_the_start():
    radiation = engine.radiation_share()
    assert f"{100 * radiation:.3f}" == "0.009"
    assert f"{100 * radiation * engine.TODAY / (radiation * engine.TODAY + engine.OMEGA_M):.0f}" == "24"
    assert (engine.PLANCK, 100 * engine.OMEGA_M) == (67.4, 31.5)


def test_the_age_does_not_hang_on_the_number_of_steps():
    """Early on dark energy counts for nothing, and the sum has a closed form."""
    radiation = engine.radiation_share()
    even = radiation / engine.OMEGA_M
    a = 1 / engine.TODAY
    closed = 2 / (3 * math.sqrt(engine.OMEGA_M)) * ((a - 2 * even) * math.sqrt(a + even) + 2 * even**1.5)
    assert closed * engine.HUBBLE_GYR / engine.PLANCK * 1e9 == pytest.approx(START.age_yr, rel=1e-6)
    assert engine.STEPS == 400


def test_only_a_black_body_of_2_725_kelvin_goes_through_the_43_points():
    assert len(engine.FIRAS) == 43
    misses = {t: cosmicglow_figures(engine.Look(guess_k=t)).misfit_percent for t in (2.3, 2.72, 2.725, 2.73, 3.0, 3.2)}
    assert f"{misses[2.725]:.2f}" == "0.02"
    # The page says "through the points" below a tenth of a per cent: at one step of its slider only.
    assert misses[2.72] > 0.1 and misses[2.73] > 0.1
    assert (f"{misses[2.3]:.1f}", f"{misses[3.0]:.1f}", f"{misses[3.2]:.1f}") == ("26.4", "23.6", "44.5")
    # The uncertainty is thinner than the drawing's dots, some 10 MJy/sr to each side.
    assert max(sigma for _, _, sigma in engine.FIRAS) / 1000 < 1


def test_the_highest_point_lies_at_1_8_mm_since_the_brightness_is_per_frequency():
    waves_cm = max(engine.FIRAS, key=lambda point: point[1])[0]
    assert f"{10 / waves_cm:.1f}" == "1.8"


def test_every_black_body_of_the_slider_fits_into_the_chart():
    assert max(engine.brightness_mjy(0.1 * k, engine.MOST_GUESS) for k in range(1, 221)) < 650


@pytest.mark.parametrize("stretch", [0.99, 1089.1, math.nan])
def test_a_stretch_before_the_clearing_or_after_today_is_refused(stretch):
    with pytest.raises(ValueError, match="1 to 1089 times"):
        engine.Look(stretch)


@pytest.mark.parametrize("guess", [2.29, 3.21, math.nan])
def test_a_black_body_beyond_the_slider_is_refused(guess):
    with pytest.raises(ValueError, match=r"2\.3 to 3\.2 K"):
        engine.Look(guess_k=guess)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("cosmicglow")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert {key: r.expected for key, r in checked.items()} == {
        "photons": 411.0,
        "clearing": 380_000.0,
        "spectrum": 2.72548,
        "cloud": 9.15,
        "water": 17e6,
        "dark": 3e6,
    }
    assert f"{checked['cloud'].measured:.2f}" == "9.32"
    stretches = {case.key: case.setting.get("stretch") for case in checks.CASES}
    assert f"{engine.TODAY / float(stretches['cloud'] or 1):.2f}" == "3.42"
    assert f"{float(stretches['water'] or 1):.1f}" == "10.9" and f"{float(stretches['dark'] or 1):.1f}" == "3.7"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "about 411 photons" in said["photons"] and "2.72548" in said["photons"]
    # Who found it, when, with what, and the prize.
    assert all(word in said["photons"] for word in ("In 1964", "could not account for", "Horn Antenna", "In 1978"))
    assert "380,000 years" in said["clearing"] and "1,089" in said["clearing"]
    assert "2.725 K BB spectrum and the residual" in said["spectrum"]
    assert "9.15 ± 0.72 K" in said["cloud"] and "2.41837" in said["cloud"]
    assert "273-373K" in said["water"] and "10-17 million years" in said["water"]
    assert "within 3 million years" in said["dark"] and "798 K" in said["dark"]
    assert "part of the static you will see is the afterglow of the big bang" in said["dark"]
