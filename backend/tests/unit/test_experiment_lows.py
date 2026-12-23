"""The wind that goes round, the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the push of
1.9 mN on a kilogram, a five-thousandth of its weight; 65 km/h along straight
isobars, 53 round the low; the steepest high, 1.7 hPa in 100 km; the equator's
6.7 hours without drag and 7.5 with; no nearer than 388 km at 47.5° without
drag, for ever; 51 hours with the drag over land, whose angle is 30°; the 174
km/h the turning asks for and the 123 the pressure gives; a swing's 16.2 hours,
12.0 at the pole, and faster round the low; the way against a finer step, its
energy and its turning kept; the south as the north's mirror; the refusals; and
the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import geostrophic_wind as g
from staunlabor.domain.experiments import lows_figures, lows_path

pytestmark = pytest.mark.unit

PAGE = g.Weather()
ALOFT = replace(PAGE, drag_per_h=0.0)
KMH = 3.6


def _distances_km(weather: g.Weather) -> list[float]:
    way = lows_path(weather)
    return [math.hypot(x, y) / 1000 for x, y in zip(way.xs, way.ys, strict=True)]


def test_the_pressure_pushes_a_kilogram_with_a_five_thousandth_of_its_weight():
    assert (PAGE.low_hpa, PAGE.latitude_deg, PAGE.drag_per_h, PAGE.start_km) == (20.0, 47.5, 0.1, 600.0)
    push = g.pull(20.0, 600e3)
    assert f"{1000 * push:.1f}" == "1.9" and 4900 < 9.81 / push < 5100
    assert f"{lows_figures(PAGE).slope_hpa_100km:.1f}" == "2.3"
    # Flat in the middle, steepest 500 km from it, flat far out.
    assert g.pull(20.0, 0.0) == 0.0
    assert max(range(0, 2001, 10), key=lambda km: g.pull(20.0, km * 1e3)) == 500
    assert g.pull(20.0, 2000e3) < 0.005 * g.pull(20.0, 500e3)


def test_the_push_is_the_slope_of_the_low_s_pressure():
    def pressure(r: float) -> float:
        return -2000 * math.exp(-(r**2) / (2 * 500e3**2))

    for r in (100e3, 600e3, 1200e3):
        slope = (pressure(r + 1) - pressure(r - 1)) / 2
        assert g.pull(20.0, r) == pytest.approx(slope / 1.2, rel=1e-5)


def test_the_balanced_winds_are_65_km_h_along_straight_lines_and_53_round_the_low():
    f = lows_figures(PAGE)
    assert f.geostrophic_ms is not None and f.gradient_ms is not None
    assert f"{KMH * f.geostrophic_ms:.0f}" == "65" and f"{KMH * f.gradient_ms:.0f}" == "53"
    # The page's equation, with the plus sign.
    c = g.coriolis(47.5)
    assert c * f.geostrophic_ms == pytest.approx(c * f.gradient_ms + f.gradient_ms**2 / 600e3, rel=1e-12)
    # Set going at that speed, the air does keep circling: the push bends its way into the circle.
    assert c * f.gradient_ms + f.gradient_ms**2 / 600e3 == pytest.approx(g.pull(20.0, 600e3), rel=1e-12)


def test_a_high_can_be_no_steeper_than_1_7_hpa_in_100_km():
    c, r = g.coriolis(47.5), 500e3
    steepest = 1.2 * r * c**2 / 4
    assert f"{1000 * steepest:.1f}" == "1.7"
    # f·v_g = f·v − v²/r has a real root up to there and none beyond.
    assert (c * r) ** 2 - 4 * r * steepest / 1.2 == pytest.approx(0.0, abs=1e-9)
    # The page's low is steeper than any high there.
    assert lows_figures(replace(PAGE, start_km=500.0)).slope_hpa_100km > 1000 * steepest


def test_on_the_equator_the_air_is_in_the_middle_after_6_7_hours_and_7_5_with_drag():
    free, dragged = (lows_figures(replace(w, latitude_deg=0.0)) for w in (ALOFT, PAGE))
    assert free.arrived_h is not None and dragged.arrived_h is not None
    assert f"{free.arrived_h:.1f}" == "6.7" and f"{dragged.arrived_h:.1f}" == "7.5"
    # Straight: it never leaves the line it started on.
    assert set(lows_path(replace(ALOFT, latitude_deg=0.0)).ys) == {0.0}
    # And no wind is balanced there; nothing swings; the drag turns it all the way.
    assert (free.geostrophic_ms, free.gradient_ms, free.swing_h, free.crossing_deg) == (None, None, None, 90.0)


def test_at_47_5_degrees_without_drag_it_never_comes_nearer_than_388_km():
    f = lows_figures(ALOFT)
    assert f.arrived_h is None and f"{f.nearest_km:.0f}" == "388"
    # It swings between there and where it started, nearer each time to neither.
    away = _distances_km(ALOFT)
    turns = [away[i] for i in range(1, len(away) - 1) if away[i] <= min(away[i - 1], away[i + 1])]
    assert len(turns) >= 5 and all(near == pytest.approx(f.nearest_km, abs=0.1) for near in turns)
    assert max(away) == pytest.approx(600.0, abs=0.01)


def test_with_the_page_s_drag_it_winds_inwards_and_is_104_km_away_after_three_days():
    f = lows_figures(PAGE)
    assert f.arrived_h is None and f"{f.nearest_km:.0f}" == "104"
    assert f"{_distances_km(PAGE)[-1]:.0f}" == "104"


def test_over_land_it_is_in_the_middle_after_51_hours_and_the_angle_is_30_degrees():
    f = lows_figures(replace(PAGE, drag_per_h=0.22))
    assert f.arrived_h is not None and f"{f.arrived_h:.0f}" == "51"
    assert f"{f.crossing_deg:.0f}" == "30"
    assert lows_figures(ALOFT).crossing_deg == 0.0


def test_to_get_to_300_km_it_would_need_174_km_h_and_the_low_gives_it_123():
    c = g.coriolis(47.5)
    needed = c * (600e3**2 - 300e3**2) / (2 * 300e3)
    # The pressure's work on the way, summed metre by metre rather than by the closed form.
    steps = 3000
    work = sum(g.pull(20.0, 300e3 + (k + 0.5) * 300e3 / steps) * 300e3 / steps for k in range(steps))
    assert f"{KMH * needed:.0f}" == "174" and f"{KMH * math.sqrt(2 * work):.0f}" == "123"


def test_a_swing_takes_16_2_hours_here_12_at_the_pole_and_less_round_the_low():
    here, pole = g.swing_h(47.5), g.swing_h(90.0)
    assert here is not None and pole is not None
    assert f"{here:.1f}" == "16.2" and f"{pole:.1f}" == "12.0"
    # From the start to the next time it is as far out again.
    away = _distances_km(ALOFT)
    out = next(i for i in range(60, len(away) - 1) if away[i] >= max(away[i - 1], away[i + 1]))
    assert 11.0 < out * g.STEP_S / 3600 < here - 2


def test_the_way_keeps_its_turning_and_its_energy_and_a_finer_step_changes_nothing(monkeypatch):
    way = lows_path(ALOFT)
    c = g.coriolis(47.5)
    for x, y, u, v in list(zip(way.xs, way.ys, way.us, way.vs, strict=True))[::60]:
        r2 = x * x + y * y
        assert x * v - y * u + c * r2 / 2 == pytest.approx(c * 600e3**2 / 2, rel=1e-6)
        given = 2 * 2000 / 1.2 * (math.exp(-r2 / 5e11) - math.exp(-(600e3**2) / 5e11))
        assert u * u + v * v == pytest.approx(given, abs=1e-3)
    end = g.state_at(lows_path(PAGE), 72 * 3600.0)
    monkeypatch.setattr(g, "STEP_S", 75.0)
    finer = g.state_at(lows_path(PAGE), 72 * 3600.0)
    assert math.hypot(end[0] - finer[0], end[1] - finer[1]) < 1.0


def test_in_the_south_it_goes_round_the_other_way():
    north, south = lows_path(PAGE), lows_path(replace(PAGE, latitude_deg=-47.5))
    assert south.xs == north.xs and south.ys == tuple(-y for y in north.ys)
    # North: against the clock, all the way after the start.
    turning = [x * v - y * u for x, y, u, v in zip(north.xs, north.ys, north.us, north.vs, strict=True)]
    assert all(t > 0 for t in turning[1:])
    # It starts to the west, towards the middle, and is turned to its right: north.
    assert north.us[3] < 0 < north.vs[3]


def test_the_figures_are_blank_near_the_equator_only_for_straight_lines():
    near = lows_figures(replace(PAGE, latitude_deg=7.5))
    assert near.geostrophic_ms is None and near.gradient_ms is not None and near.swing_h is not None
    assert lows_figures(replace(PAGE, latitude_deg=-10.0)).geostrophic_ms is not None


def test_a_parcel_that_has_arrived_stays_and_the_clock_starts_at_naught():
    way = lows_path(replace(ALOFT, latitude_deg=0.0))
    assert way.arrived_s is not None
    x, y, *_ = g.state_at(way, 72 * 3600.0)
    assert math.hypot(x, y) == pytest.approx(50e3, rel=1e-9)
    assert g.state_at(way, 0.0) == (600e3, 0.0, 0.0, 0.0)
    with pytest.raises(ValueError, match="starts at naught"):
        g.state_at(way, -1.0)


@pytest.mark.parametrize(
    ("bad", "words"),
    [
        ({"low_hpa": 1.0}, "5 to 40 hPa"),
        ({"latitude_deg": 90.5}, "-90 to 90 degrees"),
        ({"drag_per_h": math.nan}, "0 to 0.5 of the speed"),
        ({"start_km": 1300.0}, "100 to 1200 km"),
    ],
)
def test_it_refuses_what_the_page_cannot_ask(bad: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        g.Weather(**bad)


def test_the_checks_stand_within_their_tolerances_and_say_the_figures_of_their_words():
    checks = {r.key: r for r in results("lows")}
    assert all(r.deviation <= r.tolerance for r in checks.values())
    said = {"swing": "17.45", "straight": "18.94", "round": "8.54", "drag": "31.38", "nearest": "387.72"}
    assert {key: f"{checks[key].expected:.2f}" for key in said} == said
    assert f"{checks['equator'].expected:.1f}" == "41.2" and f"{KMH * checks['equator'].expected:.0f}" == "148"
    assert [key for key, r in checks.items() if r.derived] == ["nearest", "equator"]
    # The settings, as the cases' words round them.
    assert f"{checks['straight'].setting['latitude_deg']:.1f}" == "49.0"
    assert f"{checks['straight'].setting['low_hpa']:.1f}" == "20.6"
    assert f"{checks['round'].setting['latitude_deg']:.1f}" == "43.3"
    assert f"{checks['round'].setting['low_hpa']:.1f}" == "9.9"
    # From 600 to 50 km the page's low falls by 10.2 hPa.
    assert f"{20 * (math.exp(-(0.05**2) / 0.5) - math.exp(-(0.6**2) / 0.5)):.1f}" == "10.2"
