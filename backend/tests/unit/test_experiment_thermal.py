"""The heat picture: the engine, every figure its page states, and its checks."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import thermal_image as t

pytestmark = pytest.mark.unit


def _planck_sum(t_k: float, low_m: float, high_m: float, steps: int = 20000) -> float:
    """Planck's law summed over a band by the midpoint rule: a second way to
    the engine's series that shares nothing with it but the constants."""
    step = (high_m - low_m) / steps
    return step * sum(t.spectral_radiance(low_m + (j + 0.5) * step, t_k) for j in range(steps))


def test_the_constants_are_planck_s_and_their_consequences():
    # CODATA's c₂, σ and b, which it prints to ten digits.
    assert math.isclose(t.C2, 1.438776877e-2, rel_tol=1e-9)
    assert math.isclose(t.SIGMA, 5.670374419e-8, rel_tol=1e-9)
    assert math.isclose(t.WIEN_B, 2.897771955e-3, rel_tol=1e-9)
    # The page's equation writes b = 2898 µm·K.
    assert round(t.WIEN_B * 1e6) == 2898
    # Wien's x is the root of x = 5(1 − e^(−x)), 4.965114231744276 (Wikipedia's table).
    assert math.isclose(t.WIEN_X, 5 * (1 - math.exp(-t.WIEN_X)), rel_tol=1e-15)
    assert math.isclose(t.WIEN_X, 4.965114231744276, rel_tol=1e-15)


def test_the_share_s_series_is_planck_s_integral():
    for t_k in (273.15, 307.15, 373.15):
        for low, high in ((8e-6, 14e-6), (3e-6, 5e-6), (1e-6, 30e-6)):
            band = t.Band(low, high)
            assert t.band_radiance(t_k, band) == pytest.approx(_planck_sum(t_k, low, high), rel=1e-7)
    # None of the light below a short wavelength; Wikipedia's percentiles, λT in
    # µm·K to four or five digits, at both ends of the table.
    assert t.below_share(1e-6, 300.0) < 1e-16
    for lambda_t, share in ((910, 0.0001), (1448, 0.01), (2195, 0.1), (9376, 0.9), (51613, 0.999)):
        assert t.below_share(lambda_t * 1e-6 / 300.0, 300.0) == pytest.approx(share, rel=2e-3, abs=2e-6)


def test_the_peak_is_where_planck_s_curve_is_highest():
    for t_k in (294.15, 307.15, 333.15):
        peak = t.peak_m(t_k)
        here = t.spectral_radiance(peak, t_k)
        assert here > t.spectral_radiance(peak * 1.001, t_k)
        assert here > t.spectral_radiance(peak * 0.999, t_k)
    # Wien's 25.0 %: a quarter of the light lies below the peak.
    assert t.below_share(t.peak_m(307.15), 307.15) == pytest.approx(0.25, abs=1e-4)


def test_the_apparent_temperature_inverts_the_band():
    band = t.Band()
    for c in (0.0, 21.0, 34.0, 99.0):
        k = t.kelvin(c)
        assert t.apparent_k(t.band_radiance(k, band), band) == pytest.approx(k, abs=1e-9)
    scene = t.Scene()
    # A black body shows its own temperature; a perfect mirror, the room's or the hand's.
    assert t.apparent_c(scene, 1.0, 60.0) == pytest.approx(60.0, abs=1e-9)
    assert t.apparent_c(scene, 0.0, 60.0) == pytest.approx(21.0, abs=1e-9)
    assert t.apparent_c(scene, 0.0, 60.0, "hand") == pytest.approx(t.figures(scene).hand_seen_c, abs=1e-9)
    # In between, the light is the mixture, not the temperature: half of 60 °C
    # and half of 21 °C show warmer than their mean.
    assert t.apparent_c(scene, 0.5, 60.0) > 40.5


def test_in_a_room_all_at_one_temperature_the_camera_sees_no_difference():
    for room in (10.0, 21.0, 30.0):
        scene = t.Scene(water_c=room, room_c=room)
        for e in (0.075, 0.5, 0.9, 1.0):
            assert t.apparent_c(scene, e, room) == pytest.approx(room, abs=1e-9)


def test_the_emissivities_are_the_tables():
    cups = dict(t.CUPS)
    assert [name for name, _ in t.CUPS] == ["black", "metal", "white", "glass"]
    assert cups["black"].emissivity == cups["white"].emissivity == 0.9
    assert cups["metal"].emissivity == 0.075
    assert cups["glass"].emissivity == 0.95
    assert t.Scene().skin == 0.98 and t.Scene().water == 0.96


def test_the_figures_the_page_states():
    f = t.figures(t.Scene())
    black, metal, white, glass = f.cups
    # Skin at 34 °C brightest at 9.4 µm; 38 % of its light in 8–14 µm.
    assert round(f.hand_peak_m * 1e6, 2) == 9.43
    assert round(f.hand_peak_m * 1e6, 1) == 9.4
    assert round(100 * f.hand_share) == 38
    # The water at 60 °C at 8.7 µm, the room at 21 °C at 9.9 µm, a filament at 2500 K at 1.2 µm.
    assert round(f.water_peak_m * 1e6, 1) == 8.7
    assert round(f.room_peak_m * 1e6, 1) == 9.9
    assert round(t.peak_m(2500.0) * 1e6, 1) == 1.2
    # A black body at 34 °C sends 505 W/m², skin 495 W/m².
    assert round(t.exitance_w_m2(t.kelvin(34.0))) == 505
    assert round(f.hand_exitance_w_m2) == 495
    # The camera: the painted mugs 56.6 °C, white as black; the glass 58.3; the
    # steel 24.4, and 35.9 where the hand is mirrored in it, warmer than the
    # hand itself, 33.8; the water's surface 58.6.
    assert round(black.apparent_c, 1) == round(white.apparent_c, 1) == 56.6
    assert round(glass.apparent_c, 1) == 58.3
    assert round(metal.apparent_c, 1) == 24.4
    assert round(metal.mirror_c, 1) == 35.9
    assert round(f.hand_seen_c, 1) == 33.8
    assert metal.mirror_c > f.hand_seen_c
    assert round(f.surface_seen_c, 1) == 58.6
    # On the painted mugs the hand's picture adds a single degree.
    assert round(black.mirror_c - black.apparent_c) == 1
    assert {r.true_c for r in f.cups} == {60.0}


def test_ice_water_shows_the_steel_mug_near_the_room_and_the_painted_ones_cold():
    f = t.figures(t.Scene(water_c=0.0))
    black, metal, _, _ = f.cups
    # The painted mugs 2.3 °C, the steel one 19.6 °C in the room's 21.
    assert round(black.apparent_c, 1) == 2.3
    assert round(metal.apparent_c, 1) == 19.6


def test_the_engine_refuses_what_the_exhibit_cannot_be():
    with pytest.raises(ValueError):
        t.Band(14e-6, 8e-6)
    with pytest.raises(ValueError):
        t.Band(0.5e-6, 8e-6)
    with pytest.raises(ValueError):
        t.Cup(0.0)
    with pytest.raises(ValueError, match="liquid"):
        t.Scene(water_c=120.0)
    with pytest.raises(ValueError):
        t.Scene(room_c=50.0)
    with pytest.raises(ValueError):
        t.Scene(hand_c=10.0)
    with pytest.raises(ValueError):
        t.Scene(skin=1.5)
    with pytest.raises(ValueError):
        t.spectral_radiance(0.0, 300.0)
    with pytest.raises(ValueError):
        t.below_share(1e-3, 300.0)
    with pytest.raises(ValueError):
        t.peak_m(0.0)
    with pytest.raises(ValueError):
        t.exitance_w_m2(300.0, 1.2)
    with pytest.raises(ValueError):
        t.apparent_k(1e9, t.Band())
    with pytest.raises(ValueError):
        t.seen_radiance(t.Scene(), 0.5, 60.0, "ceiling")
    with pytest.raises(ValueError):
        t.seen_radiance(t.Scene(), -0.1, 60.0)


def test_every_check_case_holds_within_its_tolerance():
    results = checks.results("thermal")
    assert [r.key for r in results] == ["sigma", "wien", "median", "band", "polished", "mirror"]
    for r in results:
        assert r.deviation <= r.tolerance, r.key
    by_key = {r.key: r for r in results}
    # The words of the cases: 504.68 W/m², 9.434 µm, 0.49996 of the light,
    # 38.05 %, 24.42 °C and 35.93 °C.
    assert round(by_key["sigma"].measured, 2) == 504.68
    assert round(by_key["wien"].measured * 1e6, 3) == 9.434
    # The peak per frequency, Wikipedia's 5099 µm·K, would put skin's at 16.6 µm.
    assert round(5099 / 307.15, 1) == 16.6
    # Half of skin's light below 13.37 µm, the rest beyond 13.4 µm.
    assert round(by_key["median"].measured, 5) == 0.49996
    assert round(4107 / 307.15, 2) == 13.37
    assert round(4107 / 307.15, 1) == 13.4
    assert round(100 * by_key["band"].measured, 2) == 38.05
    assert round(by_key["polished"].measured, 2) == 24.42
    assert round(by_key["mirror"].measured, 2) == 35.93
    # Who took the light's temperature for the mean, 0.075·60 + 0.925·21, would say 23.9 °C.
    assert round(0.075 * 60 + 0.925 * 21, 1) == 23.9
