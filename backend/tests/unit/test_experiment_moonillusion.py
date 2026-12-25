"""The engine of the big moon on the horizon against what its page states.

Every figure in the page's sentences is asserted here: half a degree; 31.1 minutes of arc on the horizon and 31.6 overhead,
1.7 % less, since the moon is 1.7 % or some 6350 km farther; 14 % between the nearest and the farthest moon; the disc on the
horizon 16 % flatter than wide, 26.1 minutes high, and hardly at all from 10 degrees up; a disc of not quite 6 mm that covers
it at arm's length, low and high, and the 12 mm that are enough
for the nearest moon and a pupil of 5 mm; the 50 % the low moon is usually said to look wider, and what people say of its distance.
The distance against vectors, an edge against a chain of small steps, the refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import moonillusion as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import moon_illusion as engine
from staunlabor.domain.experiments import moonillusion_figures, moonillusion_mean_pct

pytestmark = pytest.mark.unit

LOW = engine.Moon()
HIGH = engine.Moon(altitude_deg=90.0)


def test_the_page_starts_with_the_mean_moon_standing_on_the_horizon():
    assert (LOW.altitude_deg, LOW.distance_km) == (0.25, 384_400.0)
    # The disc stands just on the horizon, at every distance the slider allows.
    for distance in engine.DISTANCE_KM:
        assert 0 < moonillusion_figures(engine.Moon(0.25, distance)).foot_deg < 0.05


def test_low_the_moon_is_1_7_percent_narrower_than_overhead_since_it_is_farther():
    low, high = moonillusion_figures(LOW), moonillusion_figures(HIGH)
    assert (f"{low.width_arcmin:.1f}", f"{high.width_arcmin:.1f}") == ("31.1", "31.6")
    assert round(low.width_arcmin / 60, 1) == round(high.width_arcmin / 60, 1) == 0.5
    assert f"{low.narrower_pct:.1f}" == f"{low.farther_pct:.1f}" == "1.7"
    assert 6300 < low.range_km - high.range_km < 6400
    assert high.range_km == pytest.approx(384_400 - 6371)
    assert high.narrower_pct == pytest.approx(0, abs=1e-9)


def test_nearest_and_farthest_moon_differ_by_14_percent_far_more_than_low_and_high():
    near, far = (moonillusion_figures(engine.Moon(0.25, d)).width_arcmin for d in engine.DISTANCE_KM)
    assert f"{100 * (near / far - 1):.0f}" == "14"


def test_the_air_presses_the_moon_on_the_horizon_flat_by_16_percent():
    low = moonillusion_figures(LOW)
    assert f"{low.flatter_pct:.0f}" == "16" and f"{low.height_arcmin:.1f}" == "26.1"
    for tenths in range(100, 901, 5):
        assert 0 < moonillusion_figures(engine.Moon(tenths / 10)).flatter_pct < 1


def test_higher_is_always_wider_and_rounder():
    row = [moonillusion_figures(engine.Moon(quarter / 4)) for quarter in range(1, 361)]
    for lower, higher in itertools.pairwise(row):
        assert lower.width_arcmin < higher.width_arcmin and lower.flatter_pct > higher.flatter_pct


def test_the_same_disc_of_not_quite_6_mm_covers_it_low_and_high():
    low, high = moonillusion_figures(LOW).cover_mm, moonillusion_figures(HIGH).cover_mm
    assert (f"{low:.1f}", f"{high:.1f}", engine.ARM_CM) == ("5.8", "5.9", 64.0)
    # The page's advice, 12 mm: to hide the moon from every point of a pupil the disc must be wider by the pupil, here 5 mm.
    # That is enough for the nearest moon too.
    assert moonillusion_figures(engine.Moon(90.0, engine.DISTANCE_KM[0])).cover_mm + 5 < 12


def test_the_distance_is_the_one_vectors_give():
    """The visitor on top of the earth, the moon somewhere on its circle round the earth's centre."""
    for degrees in (0, 20, 45, 70, 89):
        x, y = 384_400 * math.sin(math.radians(degrees)), 384_400 * math.cos(math.radians(degrees))
        altitude = math.degrees(math.atan2(y - engine.EARTH_KM, x))
        assert engine.range_km(384_400, altitude) == pytest.approx(math.hypot(x, y - engine.EARTH_KM), rel=1e-12)


def test_an_edge_is_seen_where_lifting_it_again_and_again_ends():
    """``x = t + R(x)`` run in a ring until it stands."""
    half = moonillusion_figures(LOW).width_arcmin / 120
    true = LOW.altitude_deg - engine.lift_arcmin(LOW.altitude_deg) / 60
    edges = []
    for start in (true - half, true + half):
        seen = start
        for _ in range(200):
            seen = start + engine.lift_arcmin(seen) / 60
        edges.append(seen)
    low = moonillusion_figures(LOW)
    assert low.foot_deg == pytest.approx(edges[0], abs=1e-12)
    assert low.height_arcmin == pytest.approx(60 * (edges[1] - edges[0]), abs=1e-9)


def test_the_illusion_s_usual_size_and_what_people_say_are_the_sources():
    assert (engine.SEEN_RATIO, engine.SAY_CLOSER_PCT, engine.SAY_FARTHER_PCT) == (1.5, 90, 5)


def test_settings_are_averaged_and_the_rounds_start_too_big_and_too_small_in_turn():
    assert moonillusion_mean_pct((1.2, 1.0)) == pytest.approx(10)
    assert moonillusion_mean_pct((1.0,)) == 0
    assert len(engine.ROUNDS) == 8
    assert [start > given for given, start in engine.ROUNDS] == [True, False] * 4


@pytest.mark.parametrize("change", [{"altitude_deg": 0.2}, {"altitude_deg": 91.0}, {"altitude_deg": math.nan}])
def test_a_height_out_of_bounds_is_refused(change):
    with pytest.raises(ValueError, match="90 degrees high"):
        engine.Moon(**change)


@pytest.mark.parametrize("distance", [356_000.0, 407_000.0, math.nan])
def test_a_distance_out_of_bounds_is_refused(distance):
    with pytest.raises(ValueError, match="356400 to 406700 km"):
        engine.Moon(distance_km=distance)


@pytest.mark.parametrize(
    ("ratios", "says"), [((), "one to eight"), ((1.0,) * 9, "one to eight"), ((0.0,), "above naught")]
)
def test_settings_that_are_none_are_refused(ratios, says):
    with pytest.raises(ValueError, match=says):
        moonillusion_mean_pct(ratios)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("moonillusion")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {
        "overhead": "31.60",
        "nearest": "34.10",
        "farther": "1.50",
        "lift": "9.90",
        "squash": "5.00",
        "cover": "5.88",
    }
    assert {key: f"{r.expected:.2f}" for key, r in checked.items()} == said
    assert f"{checked['farther'].measured:.2f}" == "1.68"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "1896" in said["overhead"] and "29.3 to 34.1" in said["nearest"] and "356400" in said["nearest"]
    assert "about 1.5 percent farther" in said["farther"] and "9.9′ at 5°" in said["lift"]
    assert "64 centimetres" in said["cover"]
