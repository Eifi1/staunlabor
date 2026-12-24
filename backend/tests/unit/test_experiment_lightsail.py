"""The light that pushes (``light_pressure.py``, the page ``lightsail``): the time loop against what
is known of it in closed form, the tilt that drives most, every figure the page's words state, and
what the engine refuses."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import light_pressure as e

START = e.Sail()
FACING = e.Sail(tilt_deg=0.0)
INWARDS = e.Sail(tilt_deg=-35.0)
IKAROS = e.Sail(e.IKAROS_EDGE_M, e.IKAROS_KG, 0.63, 35.0)
LIGHTEST = e.Sail(150.0, 50.0, 1.0, 0.0)
#: From the Sun to Akatsuki, launched on the same rocket, on 9 July 2010 (JPL Horizons, target -5).
AKATSUKI_AU = 1.0654
EARTH_KM_S = math.sqrt(e.GM_AU3_Y2) * e.AU_M / e.YEAR_S / 1000


def _far(place: e.Place) -> float:
    return math.hypot(place.x_au, place.y_au)


def _last_km_s(flight: e.Flight) -> float:
    a, b = flight.places[-2:]
    return math.hypot(b.x_au - a.x_au, b.y_au - a.y_au) / (b.t_y - a.t_y) * e.AU_M / e.YEAR_S / 1000


# ── the way ─────────────────────────────────────────────────────────────────


def test_edge_on_the_light_does_nothing_and_the_sail_stays_on_the_earths_way():
    for tilt in (-90.0, 90.0):
        flight = e.fly(e.Sail(tilt_deg=tilt))
        assert flight.end == "time"
        assert flight.nearest_au == pytest.approx(1, abs=1e-9)
        assert flight.furthest_au == pytest.approx(1, abs=1e-9)
        # Three years: three rounds of a year, back where it started to within the year's odd minutes.
        assert flight.places[-1].x_au == pytest.approx(1, abs=1e-3)


@pytest.mark.parametrize("mass", [100.0, 150.0, 300.0, 500.0])
def test_facing_the_sun_it_flies_an_ellipse_and_comes_back_to_the_start_distance(mass):
    sail = e.Sail(mass_kg=mass, tilt_deg=0.0)
    beta = e.lightness(sail)
    flight = e.fly(sail)
    assert flight.furthest_au == pytest.approx(1 / (1 - 2 * beta), rel=1e-5)
    assert flight.nearest_au == pytest.approx(1, abs=1e-9)
    # Kepler's third law under a pull (1 − β) times as strong.
    axis = (1 + 1 / (1 - 2 * beta)) / 2
    period = axis**1.5 / math.sqrt(1 - beta)
    back = min((p for p in flight.places if 0.6 * period < p.t_y < 1.4 * period), key=_far)
    assert back.t_y == pytest.approx(period, abs=0.005)
    # Straight outwards the light gives no swing round the Sun: x·v − y·u stays the same.
    a, b = flight.places[400:402]
    swing = (a.x_au * b.y_au - a.y_au * b.x_au) / (b.t_y - a.t_y)
    assert swing == pytest.approx(math.sqrt(e.GM_AU3_Y2), rel=1e-3)


def test_smaller_steps_give_the_same_way(monkeypatch):
    coarse = {tilt: e.fly(e.Sail(tilt_deg=tilt)) for tilt in (35.0, -35.0)}
    monkeypatch.setattr(e, "STEPS", 12_000)
    monkeypatch.setattr(e, "KEPT_EVERY", 16)
    fine = e.fly(START)
    assert _far(fine.places[-1]) == pytest.approx(_far(coarse[35.0].places[-1]), abs=1e-6)
    near = e.fly(INWARDS)
    for a, b in zip(near.places[:250], coarse[-35.0].places[:250], strict=True):
        assert (a.x_au, a.y_au) == pytest.approx((b.x_au, b.y_au), abs=1e-4)


def test_only_a_sail_pushed_half_as_hard_as_it_is_pulled_flies_off_facing_the_sun():
    assert e.lightness(LIGHTEST) > 0.5
    flight = e.fly(LIGHTEST)
    assert flight.end == "far"
    # Every sail that faces the Sun and does not end far out has turned back within the three years.
    for mass in range(50, 501, 50):
        for edge in range(10, 151, 20):
            sail = e.Sail(float(edge), float(mass), 1.0, 0.0)
            shown = e.fly(sail)
            if shown.end == "time":
                assert shown.furthest_au == pytest.approx(1 / (1 - 2 * e.lightness(sail)), rel=1e-4)


# ── the tilt ────────────────────────────────────────────────────────────────


def test_the_push_is_never_towards_the_sun_and_yet_brakes_or_drives():
    for tilt in range(-90, 91):
        assert e.out_share(tilt) >= 0
        assert (e.along_share(tilt) > 1e-12) == (0 < tilt < 90)
        both = math.hypot(e.out_share(tilt), e.along_share(tilt))
        assert both == pytest.approx(math.cos(math.radians(tilt)) ** 2)


def test_tilted_by_35_degrees_38_per_cent_of_the_push_drives():
    assert pytest.approx(35.3, abs=0.05) == e.BEST_TILT_DEG
    assert e.along_share(e.BEST_TILT_DEG) == pytest.approx(0.38, abs=0.006)
    assert e.out_share(e.BEST_TILT_DEG) == pytest.approx(0.54, abs=0.006)
    assert e.along_share(35.0) == pytest.approx(e.along_share(e.BEST_TILT_DEG), rel=1e-4)
    assert max(range(-90, 91), key=e.along_share) == 35


# ── the page's figures ──────────────────────────────────────────────────────


def test_a_square_metre_of_mirror_is_pushed_by_less_than_a_grain_of_sand_weighs():
    push = e.pressure_pa(1.0, 1.0)
    assert push * 1e6 == pytest.approx(9.08, abs=0.005)
    assert push / e.G0 * 1e6 == pytest.approx(0.93, abs=0.005)
    grain = e.QUARTZ_KG_M3 * math.pi / 6 * 1e-9
    assert grain * 1e6 == pytest.approx(1.4, abs=0.05)
    assert push < grain * e.G0
    # Only a grain that large: one of half a millimetre weighs less than the push.
    assert push > grain / 8 * e.G0
    # Black foil, which swallows the light, gets half of it.
    assert e.pressure_pa(0.5, 1.0) * 1e6 == pytest.approx(4.54, abs=0.005)
    assert e.pressure_pa(1.0, 0.5) == pytest.approx(4 * push)


def test_the_starts_sail():
    shown = e.figures(START)
    assert START.edge_m**2 == 10_000
    assert e.STEPS == 3000
    assert e.SHOWN_Y == 3
    assert shown.loading_g_m2 == pytest.approx(10)
    assert shown.lightness == pytest.approx(0.138, abs=0.0005)
    assert shown.push_n * 1000 == pytest.approx(54.8, abs=0.05)
    assert shown.weight_g == pytest.approx(5.6, abs=0.05)
    assert shown.day_m_s == pytest.approx(47, abs=0.5)
    facing = e.figures(FACING)
    assert facing.weight_g == pytest.approx(8.3, abs=0.05)
    assert pytest.approx(5.93, abs=0.005) == e.SUN_GM / e.AU_M**2 * 1000


def test_out_to_mars_in_7_months_and_in_to_venus_in_7():
    out = e.fly(START)
    assert out.end == "time"
    assert out.mars_y * 12 == pytest.approx(6.6, abs=0.05)
    assert _far(out.places[-1]) == pytest.approx(2.28, abs=0.005)
    near = e.fly(INWARDS)
    assert near.end == "near"
    assert near.venus_y * 12 == pytest.approx(6.8, abs=0.05)
    assert near.places[-1].t_y * 12 == pytest.approx(12.6, abs=0.05)


def test_driven_on_it_ends_up_slower_and_braked_faster():
    assert pytest.approx(29.8, abs=0.05) == EARTH_KM_S
    assert _last_km_s(e.fly(START)) == pytest.approx(20.6, abs=0.1)
    assert _last_km_s(e.fly(INWARDS)) == pytest.approx(61, abs=0.5)


def test_facing_the_sun_it_gets_to_1_38_and_is_back_after_17_months():
    flight = e.fly(FACING)
    assert flight.furthest_au == pytest.approx(1.38, abs=0.005)
    back = min((p for p in flight.places if 1 < p.t_y < 2), key=_far)
    assert back.t_y * 12 == pytest.approx(17, abs=0.5)


def test_tilted_a_little_it_swings_out_and_back():
    for tilt, near, far, last in ((-3.0, 0.81, 1.31, 0.99), (-2.0, 0.87, 1.33, 1.15), (1.0, 1.0, 1.46, 1.08)):
        flight = e.fly(e.Sail(tilt_deg=tilt))
        assert flight.end == "time" and flight.mars_y is None and flight.venus_y is None
        assert flight.nearest_au == pytest.approx(near, abs=0.005)
        assert flight.furthest_au == pytest.approx(far, abs=0.005)
        assert _far(flight.places[-1]) == pytest.approx(last, abs=0.005)


def test_ikaros_gets_63_per_cent_of_a_mirrors_push_and_hardly_anywhere():
    mirror = e.pressure_pa(1.0, 1.0) * e.IKAROS_EDGE_M**2
    assert mirror * 1000 == pytest.approx(1.78, abs=0.005)
    assert e.IKAROS_N / mirror == pytest.approx(0.63, abs=0.005)
    # It was farther out than 1 au, so its mirror was better: some 71 % at the distance of its companion Akatsuki.
    assert AKATSUKI_AU > 1
    assert pytest.approx(0.71, abs=0.005) == e.IKAROS_N / (mirror / AKATSUKI_AU**2)
    assert pytest.approx(0.114, abs=0.0005) == 1000 * e.IKAROS_N / e.G0
    assert pytest.approx(0.31, abs=0.005) == e.IKAROS_N / e.IKAROS_KG * 86_400
    shown = e.figures(IKAROS)
    assert shown.loading_g_m2 / 1000 == pytest.approx(1.6, abs=0.05)
    assert shown.loading_g_m2 / e.figures(START).loading_g_m2 == pytest.approx(160, abs=3)
    flight = e.fly(IKAROS)
    assert flight.end == "time"
    assert _far(flight.places[-1]) == pytest.approx(1.009, abs=0.0005)


# ── the bounds, the checks ──────────────────────────────────────────────────


def test_it_refuses_what_is_out_of_bounds():
    with pytest.raises(ValueError, match="10 to 150 m"):
        e.Sail(edge_m=9)
    with pytest.raises(ValueError, match="50 to 500 kg"):
        e.Sail(mass_kg=501)
    with pytest.raises(ValueError, match="40 to 100 %"):
        e.Sail(share=1.1)
    with pytest.raises(ValueError, match="at most 90"):
        e.Sail(tilt_deg=math.nan)
    with pytest.raises(ValueError, match="some way from the Sun"):
        e.pressure_pa(1.0, 0.0)


def test_the_checks_hold():
    results = {r.key: r for r in checks.results("lightsail")}
    assert list(results) == ["mirror", "mars", "design", "tilt", "facing", "spiral"]
    for result in results.values():
        assert result.deviation <= result.tolerance, result.key
    assert results["design"].deviation == pytest.approx(0.006, abs=0.0005)
    assert results["spiral"].deviation == pytest.approx(0.005, abs=0.0005)
