"""The climbing wine's engine against the physics and the sources its page states.

Every figure in the page's sentences is asserted here: the wine of 13 per cent on the page's glass, its speed, its pull and
the pull it needs, the tears' spacing and size; the lid; the strongest climb between beer and spirits; the cooling beside
the paper's infrared pictures; the balances the closed form came from; the refusals; and the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import wineglass as checks
from staunlabor.domain.experiments import tears_of_wine as engine
from staunlabor.domain.experiments import wine_course, wine_curve, wine_figures, wine_profile

pytestmark = pytest.mark.unit

PAGE = engine.Glass()
#: What Venerus and Nieto Simavilla's infrared camera saw, K a metre: a wine, and a cognac of 40 per cent.
FILMED_WINE = 100.0
FILMED_COGNAC = 200.0


def _f(**change: float | bool) -> engine.WineFigures:
    return wine_figures(replace(PAGE, **change))


def test_wine_climbs_the_page_s_glass_at_0_68_mm_a_second_its_skin_at_2_0():
    assert (PAGE.strength_pct, PAGE.slope_deg, PAGE.film_um, PAGE.air_mm) == (13.0, 45.0, 30.0, 10.0)
    assert not PAGE.covered
    f = _f()
    assert f"{f.mean_mm_s:.2f}" == "0.68" and f"{f.skin_mm_s:.1f}" == "2.0"
    assert f"{f.need_pa:.2f}" == "0.14" and f"{f.stress_pa:.2f}" == "0.21"
    assert f"{f.rise_s:.0f}" == "15" and f"{f.every_s:.0f}" == "10"
    assert f"{f.mass_pct:.0f}" == "10" and f"{f.tension_mn_m:.0f}" == "47"
    assert f"{f.weaker_pct_cm:.1f}" == "1.3"


def test_the_ridge_s_tears_stand_14_mm_apart_and_hold_3_cubic_millimetres():
    f = _f()
    assert f"{f.spacing_mm:.0f}" == "14" and f"{f.tear_mm3:.0f}" == "3"
    # The cap by quadrature: chords of the circle of 1.5 mm above the glass it meets at 30 degrees.
    r, floor = 1.5, 1.5 * math.cos(math.radians(30))
    steps = 20_000
    dy = (r - floor) / steps
    area = sum(2 * math.sqrt(r * r - (floor + (k + 0.5) * dy) ** 2) * dy for k in range(steps))
    assert f.tear_mm3 / f.spacing_mm == pytest.approx(area, rel=1e-5)
    assert f.every_s == pytest.approx(area / (0.030 * f.mean_mm_s), rel=1e-5)


def test_under_a_lid_the_film_runs_down_at_1_3_mm_a_second_and_is_gone_after_7_seconds():
    f = _f(covered=True)
    assert f"{f.mean_mm_s:.1f}" == "-1.3" and f.stress_pa == 0.0 and f.evaporation_g_m2_s == 0.0
    assert f.rise_s is None and f.every_s is None and f.back_um == pytest.approx(30.0)
    lid = replace(PAGE, covered=True)
    assert wine_course(lid, 0.0).height_mm == 10.0
    assert f"{10 / -f.mean_mm_s:.0f}" == "7"
    assert wine_course(lid, 7.0).height_mm > 0 == wine_course(lid, 7.6).height_mm


def test_the_climb_is_fastest_near_10_per_cent_slower_for_beer_and_for_spirits():
    curve = wine_curve(PAGE)
    best, most = max(curve, key=lambda point: point[1])
    assert best == 10.5 and f"{most:.2f}" == "0.68"
    assert curve[0][0] == 1.0 and curve[-1][0] == 70.0 and len(curve) == 139
    assert f"{_f(strength_pct=5.0).mean_mm_s:.2f}" == "0.60"
    assert f"{_f(strength_pct=40.0).mean_mm_s:.2f}" == "0.50"
    assert _f().mean_mm_s == dict(curve)[13.0]
    # At every other setting the best stays between 8 and 13 per cent.
    for film in engine.FILM:
        for slope in engine.SLOPE:
            for air in engine.AIR:
                there = wine_curve(replace(PAGE, film_um=film, slope_deg=slope, air_mm=air))
                assert 8 <= max(there, key=lambda point: point[1])[0] <= 13
    # The lid changes nothing about the curve: it is the open glass's.
    assert wine_curve(replace(PAGE, covered=True)) == curve


def test_why_there_is_a_best_more_leaves_the_stronger_wine_but_its_tension_changes_less():
    weak, wine, strong = (_f(strength_pct=s) for s in (5.0, 13.0, 40.0))
    assert weak.evaporation_g_m2_s < wine.evaporation_g_m2_s < strong.evaporation_g_m2_s
    slopes = [engine._tension(f.mass_pct)[0] - engine._tension(f.mass_pct + 1)[0] for f in (weak, wine, strong)]
    assert slopes[0] > slopes[1] > slopes[2]
    viscosities = [engine._row(f.mass_pct, 3) for f in (weak, wine, strong)]
    assert viscosities == sorted(viscosities)
    # From water to a wine's 10 per cent by weight the tension falls by a third.
    assert f"{1000 * engine._tension(10.0)[0] / 72:.2f}" == "0.66"


def test_the_cooling_makes_a_sixth_of_the_pull_and_is_three_times_the_filmed_one():
    f = _f()
    assert f"{100 * f.cooling_share:.0f}" == "16"
    assert f"{f.colder_k_cm:.1f}" == "3.4"
    # Chosen between water's slope, 71.97 mN/m at 25 °C and 67.91 at 50 °C, and ethanol's, 22.27 at 20 °C and 21.8 at 25 °C.
    assert (22.27 - 21.8) / 5 < 1000 * engine.PER_KELVIN < (71.97 - 67.91) / 25
    assert 3 < 100 * f.colder_k_cm / FILMED_WINE < 3.5
    spirit = _f(strength_pct=40.0)
    assert f"{100 * spirit.cooling_share:.0f}" == "53" and f"{spirit.colder_k_cm:.0f}" == "12"
    assert 5.5 < 100 * spirit.colder_k_cm / FILMED_COGNAC < 6


def test_the_closed_form_keeps_all_three_balances():
    for change in ({}, {"film_um": 80.0}, {"slope_deg": 90.0, "strength_pct": 40.0}, {"air_mm": 2.0, "film_um": 10.0}):
        glass = replace(PAGE, **change)
        f = wine_figures(glass)
        h, mean = glass.film_um * 1e-6, f.mean_mm_s / 1000
        density = engine._row(f.mass_pct, 1)
        viscosity = engine._row(f.mass_pct, 3) / 1000
        share = f.mass_pct / 100
        # The film law, turned round for the pull.
        weight = density * engine.G0 * math.sin(math.radians(glass.slope_deg))
        assert f.stress_pa == pytest.approx(2 * viscosity * mean / h + 2 * weight * h / 3, rel=1e-9)
        # What a metre of film loses against what it carries, and the pull that the two differences make.
        weaker = 100 * f.weaker_pct_cm / 100
        colder = 100 * f.colder_k_cm
        assert weaker * density * h * mean == pytest.approx(f.evaporation_g_m2_s / 1000 * (1 - share), rel=1e-9)
        per_kelvin = engine.WATER_CP * (1 - share) + engine.ETHANOL_CP * share
        assert colder * per_kelvin * density * h * mean == pytest.approx(
            f.evaporation_g_m2_s / 1000 * engine.LATENT, rel=1e-9
        )
        d = 1e-4
        slope = (engine._tension(f.mass_pct - d)[0] - engine._tension(f.mass_pct + d)[0]) / (2 * d / 100)
        assert f.stress_pa == pytest.approx(slope * weaker + engine.PER_KELVIN * colder, rel=1e-6)
        assert f.stress_pa > f.need_pa


def test_in_this_model_an_open_glass_always_climbs_less_air_or_a_thinner_film_faster():
    for strength in engine.STRENGTH:
        for film in engine.FILM:
            for slope in engine.SLOPE:
                assert _f(strength_pct=strength, film_um=film, slope_deg=slope, air_mm=20.0).mean_mm_s > 0
    assert _f(air_mm=2.0).mean_mm_s > _f().mean_mm_s > _f(air_mm=20.0).mean_mm_s
    assert _f(film_um=10.0).mean_mm_s > _f().mean_mm_s > _f(film_um=80.0).mean_mm_s
    assert _f(slope_deg=10.0).mean_mm_s > _f().mean_mm_s > _f(slope_deg=90.0).mean_mm_s


def test_on_an_upright_wall_the_skin_climbs_while_the_film_at_the_glass_runs_down():
    assert _f().back_um == 0.0
    upright = replace(PAGE, slope_deg=90.0)
    f = wine_figures(upright)
    assert f"{f.back_um:.0f}" == "8" and f.skin_mm_s > 0
    layers = wine_profile(upright)
    assert layers[0] == (0.0, 0.0) and layers[-1] == (30.0, pytest.approx(f.skin_mm_s, rel=1e-9))
    assert all((speed < 0) == (y < f.back_um) for y, speed in layers[1:])
    # Simpson's rule is exact for a parabola: the mean speed comes back.
    weights = [1, 4, 2, 4, 2, 4, 2, 4, 1]
    mean = sum(w * speed for w, (_, speed) in zip(weights, layers, strict=True)) / 24
    assert mean == pytest.approx(f.mean_mm_s, rel=1e-9)


def test_the_tension_s_curve_keeps_within_half_a_millinewton_of_its_table():
    for mass, _, tension, _ in engine.LIQUID:
        assert abs(1000 * engine._tension(mass)[0] - tension) < 0.5
    assert engine.LIQUID[0][2] == 72.0 and engine.LIQUID[-1][2] == 21.8


def test_the_checks_2_2_mm_of_air_give_pure_alcohol_the_laboratory_s_0_043_g_a_minute():
    # From 10 cm², in grams a minute; the case reads its 60 per cent as by volume.
    assert f"{engine.evaporation(100.0, 2.2) * 10e-4 * 60 * 1000:.3f}" == "0.044"
    assert f"{_f(strength_pct=60.0).mass_pct:.0f}" == "52" and f"{_f(strength_pct=13.8).mass_pct:.1f}" == "11.1"


def test_the_film_rises_then_gathers_then_weeps():
    f = _f()
    assert f.rise_s is not None and f.every_s is not None
    assert wine_course(PAGE, 0.0) == engine.Moment(0.0, 0.0, 0)
    half = wine_course(PAGE, f.rise_s / 2)
    assert half.height_mm == pytest.approx(5.0) and half.gathered == 0.0
    later = wine_course(PAGE, f.rise_s + 2.25 * f.every_s)
    assert later.height_mm == 10.0 and later.rows == 2 and later.gathered == pytest.approx(0.25)
    # The first row goes some 25 seconds after the film began.
    assert f"{f.rise_s + f.every_s:.0f}" == "25"


def test_refusals():
    for change, words in (
        ({"strength_pct": 0.5}, "1 to 70"),
        ({"strength_pct": math.nan}, "1 to 70"),
        ({"slope_deg": 95.0}, "10 to 90"),
        ({"film_um": 5.0}, "10 to 80"),
        ({"air_mm": 1.0}, "2 to 20"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    for seconds in (-1.0, math.inf, math.nan):
        with pytest.raises(ValueError, match="naught or more"):
            wine_course(PAGE, seconds)


def test_the_checks_hold():
    found = {r.key: r for r in results("wineglass")}
    assert list(found) == ["lid", "film", "skin", "tension", "evaporation", "spacing"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['tension'].measured:.1f}" == "46.4"
    assert f"{found['evaporation'].measured:.2f}" == "0.37"
    assert f"{found['evaporation'].expected:.2f}" == "0.35"
    # The pull worked out in the check without the engine's code, and what it and the weight do to the film.
    assert [key for key, r in found.items() if r.derived] == ["film"]
    by_hand = checks._pull_by_hand()
    assert f"{by_hand:.4f}" == "0.2051" and by_hand == pytest.approx(_f().stress_pa, rel=1e-5)
    up = 1000 * by_hand * checks._H / (2 * checks._VISCOSITY)
    assert f"{up:.3f}" == "2.012" and f"{-found['lid'].expected:.3f}" == "1.335"
