"""Why glowing things turn red and then white (``blackbody_glow.py``): every figure the
page ``glow`` states, the engine's rules at their ends, and what a source measured or
tabulated, kept here as named constants."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.experiments import blackbody_glow as g
from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments import thermal_image as thermal

#: Chapman's colours of glowing steel, °C (Wikipedia, "Red heat").
SMITH_DARK_RED, SMITH_CHERRY, SMITH_ORANGE, SMITH_WHITE = 705, (815, 870), 982, 1315
#: Planck's h of 1901, from Kurlbaum's and from Lummer and Pringsheim's measurements, J·s, and
#: the two readings: S₁₀₀ − S₀ in W/m², λ_max·T in m·K; his speed of light, m/s.
PLANCK_H_1901, KURLBAUM, LUMMER, C_1901 = 6.55e-34, 731.0, 2.94e-3, 3e8
#: Betelgeuse, K, and its uncertainty; Sirius A's (Wikipedia, both).
BETELGEUSE, SIRIUS = (3779, 38), (9845, 64)
#: A real bulb turns less than this share of its power into visible light (Wikipedia).
REAL_BULB = 0.05
#: Wikipedia's "Planck's law": a black body's percentiles, µm·K.
PERCENTILES = {0.01: 1448, 0.10: 2195, 0.25: 2898, 0.50: 4107, 0.90: 9376}


def body(t_k: float, law: str = "planck") -> g.GlowFigures:
    return g.figures(g.Glow(t_k, law))  # type: ignore[arg-type]


def test_the_page_starts_with_cherry_red_steel():
    assert g.Glow() == g.Glow(1100.0, "planck")
    celsius = g.BODIES["steel"] - thermal.ZERO_C
    assert round(celsius) == 827
    assert SMITH_CHERRY[0] <= celsius <= SMITH_CHERRY[1]
    shown = body(1100.0)
    assert shown.stage == "red"
    assert shown.peak_nm == pytest.approx(2600, abs=50)
    assert 1 / shown.blue == pytest.approx(1218, abs=0.5)


def test_one_portion_of_blue_costs_more_than_one_of_red():
    shown = body(1100.0)
    assert shown.red_portion == pytest.approx(20.1, abs=0.05)
    assert shown.blue_portion == pytest.approx(29.1, abs=0.05)
    assert 1 / g.shared_out(g.RED_NM, 1100.0) == pytest.approx(27e6, rel=0.02)
    assert 1 / g.shared_out(g.BLUE_NM, 1100.0) == pytest.approx(145e9, rel=0.01)


def test_plancks_light_is_the_old_accounts_times_the_share_a_portion_leaves():
    for nm in (300.0, 550.0, 5000.0):
        for t_k in (300.0, 1100.0, 5772.0):
            share = g.radiance(g.Glow(t_k), nm) / g.radiance(g.Glow(t_k, "old"), nm)
            assert share == pytest.approx(g.shared_out(nm, t_k), rel=1e-9)
    # At long waves a portion is small change, and the two accounts meet.
    assert g.shared_out(1e6, 1100.0) == pytest.approx(1, abs=0.01)


def test_red_leads_first_then_green_by_a_little_then_blue():
    leads = {t_k: g.levels(g.Glow(float(t_k))) for t_k in range(800, 20_001, 10)}
    green = [t_k for t_k, three in leads.items() if three[1] == 1]
    assert (green[0], green[-1]) == (4860, 5830)
    assert min(min(leads[t_k]) for t_k in green) == pytest.approx(0.82, abs=0.005)
    assert all(leads[t_k][0] == 1 for t_k in leads if t_k < green[0])
    assert all(leads[t_k][2] == 1 for t_k in leads if t_k > green[-1])


def test_no_temperature_and_neither_account_shows_green_on_the_screen():
    bodies = [g.Glow(float(t_k)) for t_k in range(300, 20_001, 50)] + [g.Glow(300.0, "old")]
    for glow in bodies:
        red, green, blue = colour.linear_rgb(g.tristimulus_of(glow))
        assert green < max(red, blue)
        assert max(g.screen(glow)) == pytest.approx(1)


def test_the_words_change_where_the_page_says():
    stages = [(t_k, g.stage(g.Glow(float(t_k)))) for t_k in range(250, 20_001, 5)]
    starts = [(t_k, name) for k, (t_k, name) in enumerate(stages) if k == 0 or name != stages[k - 1][1]]
    assert [name for _, name in starts] == ["cold", "red", "warm", "white", "blue"]
    assert g.stage(g.Glow(797.9)) == "cold" and g.stage(g.Glow(798.0)) == "red"
    assert [t_k for t_k, _ in starts[2:]] == [1305, 4795, 6180]
    assert {name: g.stage(g.Glow(t_k)) for name, t_k in g.BODIES.items()} == {
        "you": "cold",
        "steel": "red",
        "bulb": "warm",
        "sun": "white",
        "sirius": "blue",
    }


def test_the_old_account_paints_every_body_the_same_light_blue():
    seen = {tuple(round(255 * c) for c in g.screen(g.Glow(t_k, "old"))) for t_k in (250.0, 1100.0, 20_000.0)}
    assert seen == {(148, 177, 255)}
    shown = body(300.0, "old")
    assert shown.stage == "old"
    assert (shown.peak_nm, shown.exitance_w_m2, shown.visible_share, shown.efficacy_lm_w) == (None,) * 4


def test_by_the_old_account_a_body_at_room_temperature_outshines_the_suns_surface():
    assert body(300.0, "old").of_the_sun == pytest.approx(1.5, abs=0.01)
    assert body(g.LEAST_K, "old").of_the_sun > 1
    # The closed sum is the light at every wavelength, summed.
    glow, steps = g.Glow(300.0, "old"), 4000
    step = (g.VISIBLE_TO_NM - g.VISIBLE_FROM_NM) / steps
    summed = sum(g.radiance(glow, g.VISIBLE_FROM_NM + (k + 0.5) * step) for k in range(steps)) * step * 1e-9
    assert g.visible_w(glow) == pytest.approx(summed, rel=1e-6)


def test_a_square_metre_at_300_kelvin_sends_one_visible_quantum_in_82_seconds():
    glow, steps = g.Glow(300.0), 4000
    step = (g.VISIBLE_TO_NM - g.VISIBLE_FROM_NM) / steps
    quanta = 0.0
    for k in range(steps):
        metres = (g.VISIBLE_FROM_NM + (k + 0.5) * step) * 1e-9
        one = thermal.PLANCK_H * thermal.LIGHT_C / metres
        quanta += math.pi * g.radiance(glow, metres * 1e9) / one * step * 1e-9
    assert 1 / quanta == pytest.approx(82, abs=0.5)
    # Summed in closed form, as the 1 beside e^x is nothing here: 2πc·(kT/hc)³·(x² + 2x + 2)·e^(−x).
    x = g.portion(g.VISIBLE_TO_NM, 300.0)
    tail = 2 * math.pi * thermal.LIGHT_C * (thermal.C2 / 300.0) ** -3 * (x * x + 2 * x + 2) * math.exp(-x)
    assert quanta == pytest.approx(tail, rel=1e-5)


def test_the_glow_grows_much_faster_than_the_heat():
    steel, bulb = body(1100.0), body(2700.0)
    assert bulb.luminance_cd_m2 / steel.luminance_cd_m2 == pytest.approx(500_000, rel=0.05)
    assert body(2200.0).exitance_w_m2 == pytest.approx(16 * (steel.exitance_w_m2 or 0))


def test_the_visible_share_and_the_lumens_a_watt():
    bulb, sun = body(2700.0), body(5772.0)
    assert bulb.visible_share == pytest.approx(0.07, abs=0.001)
    assert (bulb.visible_share or 0) > REAL_BULB
    assert bulb.efficacy_lm_w == pytest.approx(12.4, abs=0.05)
    assert sun.visible_share == pytest.approx(0.44, abs=0.005)
    assert sun.efficacy_lm_w == pytest.approx(92, abs=0.1)
    best = max(range(5000, 9000, 10), key=lambda t_k: body(float(t_k)).efficacy_lm_w or 0)
    assert best == pytest.approx(6600, abs=50)
    assert body(float(best)).efficacy_lm_w == pytest.approx(95, abs=0.5)


def test_the_percentiles_of_a_black_body_are_the_published_ones():
    for share, micrometre_kelvin in PERCENTILES.items():
        assert thermal.below_share(micrometre_kelvin * 1e-6 / 1000.0, 1000.0) == pytest.approx(share, rel=2e-3)


def test_the_peak_moves_from_the_skins_infrared_to_the_suns_green():
    you, sun = body(g.BODIES["you"]), body(g.BODIES["sun"])
    assert g.BODIES["you"] == 34 + thermal.ZERO_C
    assert you.peak_nm == pytest.approx(9400, abs=50)
    assert sun.peak_nm == pytest.approx(502, abs=0.1)


def test_the_smiths_white_is_orange_beside_daylight():
    assert SMITH_DARK_RED < SMITH_ORANGE < SMITH_WHITE
    at_white = g.Glow(SMITH_WHITE + thermal.ZERO_C)
    assert g.stage(at_white) == "warm"
    assert [round(255 * c) for c in g.screen(at_white)] == [255, 110, 0]
    assert g.stage(g.Glow(SMITH_DARK_RED + thermal.ZERO_C)) == "red"


def test_the_two_stars_differ_in_colour_within_their_uncertainties():
    for t_k in (BETELGEUSE[0] - BETELGEUSE[1], BETELGEUSE[0] + BETELGEUSE[1]):
        assert g.stage(g.Glow(float(t_k))) == "warm"
    for t_k in (SIRIUS[0] - SIRIUS[1], SIRIUS[0] + SIRIUS[1]):
        assert g.stage(g.Glow(float(t_k))) == "blue"
    assert g.BODIES["sirius"] == SIRIUS[0]


def test_planck_found_his_h_in_two_measurements_of_glowing_bodies():
    # k⁴/h³ from the light of all wavelengths, h/k from the peak, as in his §11 and §12.
    density = 4 * KURLBAUM / (C_1901 * (373.0**4 - 273.0**4))
    fourth_over_cube = density * C_1901**3 / (48 * math.pi * 1.0823)
    h_over_k = 4.9651 * LUMMER / C_1901
    h = fourth_over_cube * h_over_k**4
    assert h == pytest.approx(PLANCK_H_1901, rel=2e-3)
    short_by = 1 - PLANCK_H_1901 / thermal.PLANCK_H
    assert short_by == pytest.approx(0.0115, abs=5e-4)


@pytest.mark.parametrize(("t_k", "law"), [(249.0, "planck"), (20_001.0, "planck"), (math.nan, "old")])
def test_a_body_too_cold_or_too_hot_is_refused(t_k, law):
    with pytest.raises(ValueError, match="250 to 20000 K"):
        g.Glow(t_k, law)


def test_a_third_law_is_refused():
    with pytest.raises(ValueError, match="Planck's law or the old one"):
        g.Glow(1100.0, "wien")  # type: ignore[arg-type]
