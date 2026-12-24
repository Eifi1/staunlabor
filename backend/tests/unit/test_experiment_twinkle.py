"""The twinkling star's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the patches of 7 cm for
10 km and of 7.6 cm at the start; Jupiter's disc 224 cm wide up there, 29 patches;
the star's 29 %, Jupiter's 0.5 %, a fifty-fifth, and Mars' 8 % at its farthest; a
disc of 1.4″ as wide as a patch, and of half a second almost a star's; a lower layer
that calms the planet less; the mirror as wide as the disc; the weak limit's
32 % and where the page passes it; the wind's hundredfold slowness; the closed
formulas' limits; the waves against the integral; the refusals; and the checks.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import star_twinkling as engine
from staunlabor.domain.experiments import twinkle_figures

pytestmark = pytest.mark.unit

START = engine.Setup()
ZENITH = engine.Setup(altitude_deg=90.0)
#: Wikipedia, "Angular diameter": the smallest disc the eye resolves, 1′; Jupiter's and Mars' ranges; Betelgeuse's, ″.
EYE_ARCSEC = 60.0
JUPITER_ARCSEC = (29.8, 50.1)
MARS_FARTHEST_ARCSEC = 3.5
VENUS_NEAREST_ARCSEC = 66.0
BETELGEUSE_ARCSEC = (0.049, 0.060)
#: Wikipedia, "Fried parameter": r₀ at good observatories, m.
OBSERVATORIES_M = (0.10, 0.20)


def test_the_patches_are_7_cm_for_10_km_and_grow_towards_the_horizon():
    assert f"{100 * twinkle_figures(ZENITH).patch_m:.0f}" == "7"
    assert f"{100 * twinkle_figures(START).patch_m:.1f}" == "7.6"
    assert twinkle_figures(replace(START, altitude_deg=20.0)).patch_m > 0.12
    # However strong the layer is.
    assert twinkle_figures(replace(START, fried_m=1.0)).patch_m == twinkle_figures(START).patch_m


def test_jupiter_is_29_patches_wide_up_there_and_55_times_as_calm_as_the_star():
    assert engine.Setup(40.0, 60.0, 0.006, 0.4) == START
    assert JUPITER_ARCSEC[0] < START.size_arcsec < JUPITER_ARCSEC[1]
    f = twinkle_figures(START)
    assert f"{100 * f.width_m:.0f}" == "224" and round(f.width_m / f.patch_m) == 29
    assert f"{100 * f.star:.0f}" == "29" and f"{100 * f.disc:.1f}" == "0.5"
    # Were every patch to roll its own dice, the 29 by 29 patches would leave a twenty-ninth.
    assert round(f.star / f.disc) == 55
    assert f.weak


def test_mars_at_its_farthest_still_varies_by_8_per_cent_and_betelgeuse_like_a_star():
    f = twinkle_figures(replace(START, size_arcsec=MARS_FARTHEST_ARCSEC))
    assert f"{100 * f.disc:.0f}" == "8"
    assert BETELGEUSE_ARCSEC[0] < 0.055 < BETELGEUSE_ARCSEC[1]
    assert twinkle_figures(replace(START, size_arcsec=0.055)).disc == pytest.approx(f.star, rel=0.01)
    assert twinkle_figures(replace(START, size_arcsec=VENUS_NEAREST_ARCSEC)).disc < 0.005


def test_jupiter_is_a_point_to_the_eye_and_a_disc_of_1_4_arcseconds_is_as_wide_as_a_patch():
    assert START.size_arcsec < EYE_ARCSEC
    f = twinkle_figures(START)
    same = f.patch_m / (f.distance_m * engine.ARCSEC)
    assert f"{same:.1f}" == "1.4"
    # Up to half a second of arc it varies almost as a star; at a patch's width it is about a
    # third calmer than a point's, and by twice the width less than half as restless.
    assert f"{twinkle_figures(replace(START, size_arcsec=0.5)).disc / f.star:.2f}" == "0.91"
    assert 0.64 < twinkle_figures(replace(START, size_arcsec=same)).disc / f.star < 0.67
    assert twinkle_figures(replace(START, size_arcsec=2 * same)).disc / f.star < 0.5


def test_the_same_layer_lower_down_lets_the_planet_vary_more_and_the_star_still_more(monkeypatch):
    high = twinkle_figures(START)
    monkeypatch.setattr(engine, "LAYER_M", 1000.0)
    low = twinkle_figures(START)
    assert low.disc > 1.3 * high.disc
    assert low.star < high.star and low.disc < low.star / 10


def test_a_wider_disc_or_opening_or_calmer_air_is_never_more_restless():
    sizes = [engine.index(START, 0.005 * (66 / 0.005) ** (i / 30)) for i in range(31)]
    assert all(b < a for a, b in itertools.pairwise(sizes))
    stars = [twinkle_figures(replace(START, aperture_m=d)).star for d in (0.002, 0.006, 0.05, 0.2, 1.0, 2.0)]
    assert all(b < a for a, b in itertools.pairwise(stars))
    assert twinkle_figures(replace(START, fried_m=1.5)).star < twinkle_figures(START).star


def test_a_mirror_as_wide_as_the_disc_in_the_layer_calms_the_star_as_much():
    pinhole = replace(ZENITH, aperture_m=0.002)
    width = twinkle_figures(pinhole).width_m
    mirror = twinkle_figures(replace(ZENITH, aperture_m=width)).star
    assert mirror == pytest.approx(twinkle_figures(pinhole).disc, rel=0.002)


def test_the_weak_limit_is_32_per_cent_and_is_passed_near_the_horizon():
    assert f"{100 * math.sqrt(engine.WEAK):.0f}" == "32"
    assert twinkle_figures(ZENITH).weak
    assert not twinkle_figures(replace(START, altitude_deg=30.0)).weak
    assert not twinkle_figures(replace(START, fried_m=0.25)).weak
    assert START.fried_m > OBSERVATORIES_M[1]


def test_what_a_round_opening_leaves_is_bessel_s_function_across_the_change_of_series():
    for x in (0.7, 3.0, 11.9, 12.1, 40.0):
        n = 2000
        steps = [math.pi * (i + 0.5) / n for i in range(n)]
        j1 = sum(math.cos(a - x * math.sin(a)) for a in steps) / n
        assert engine.airy(x) == pytest.approx(2 * j1 / x, abs=1e-6)
    assert engine.airy(0.0) == 1.0 and engine.airy(-3.0) == engine.airy(3.0)


def test_the_integral_does_not_hang_on_its_800_steps(monkeypatch):
    assert engine.STEPS == 800
    coarse = [engine.index(START, size) for size in (0.005, 3.5, 40.0)]
    monkeypatch.setattr(engine, "STEPS", 6400)
    assert [engine.index(START, size) for size in (0.005, 3.5, 40.0)] == pytest.approx(coarse, rel=1e-4)


def test_the_96_waves_drawn_carry_the_index():
    f = twinkle_figures(START)
    pattern = engine.waves(START, 1)
    assert len(pattern) == 96
    for disc, share in ((False, f.star), (True, f.disc)):
        variance = sum(((w.disc if disc else w.star) * w.opening) ** 2 / 2 for w in pattern)
        # The waves stop at u² = 10, the integral does not.
        assert math.sqrt(variance) == pytest.approx(share, rel=0.02)


def test_the_star_dances_and_jupiter_does_not():
    pattern = engine.waves(START, 1)
    star = [engine.seen(pattern, i * 0.0006, False) for i in range(160)]
    disc = [engine.seen(pattern, i * 0.0006, True) for i in range(160)]
    assert min(star) < 0.7 and max(star) > 1.5
    assert max(abs(d - 1) for d in disc) < 0.02


def test_the_wind_carries_the_pattern_past_unchanged():
    assert engine.WIND_M_S == 20.0
    pattern = engine.waves(START, 1)
    before = engine.ground(pattern, 0.0, False, 9, 5, 0.02)
    # In 2 ms the wind goes two cells of 2 cm.
    after = engine.ground(pattern, 0.002, False, 9, 5, 0.02)
    for r in range(5):
        assert after[9 * r + 2 : 9 * r + 9] == pytest.approx(before[9 * r : 9 * r + 7])
    assert engine.waves(START, 2) != pattern


@pytest.mark.parametrize(
    ("change", "said"),
    [
        ({"size_arcsec": 0.004}, "0.005 to 66 arcseconds"),
        ({"size_arcsec": math.nan}, "0.005 to 66 arcseconds"),
        ({"altitude_deg": 19.0}, "20 to 90 degrees"),
        ({"aperture_m": 2.1}, "2 mm to 2 m"),
        ({"fried_m": 0.2}, "0.25 to 1.5 m"),
    ],
)
def test_what_the_page_does_not_offer_is_refused(change, said):
    with pytest.raises(ValueError, match=said):
        replace(START, **change)


def test_a_seed_and_a_ground_that_make_no_sense_are_refused():
    with pytest.raises(ValueError, match="a seed"):
        engine.waves(START, -1)
    with pytest.raises(ValueError, match="needs cells"):
        engine.ground([], 0.0, False, 0, 4, 0.02)


def test_the_checks_hold():
    found = {r.key: r for r in results("twinkle")}
    assert set(found) == {"patch", "point", "telescope", "horizon", "planet"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in found.items() if r.derived] == ["planet"]
    # The titles' figures.
    assert f"{100 * found['point'].measured:.0f}" == "25"
    assert f"{100 * found['telescope'].measured:.1f}" == f"{100 * found['planet'].measured:.1f}" == "0.5"
    assert f"{found['horizon'].measured:.1f}" == "1.9"
    assert 0.02 < found["telescope"].deviation < 0.03
    assert f"{40 * engine.ARCSEC * engine.LAYER_M:.2f}" == "1.94"
