"""Shooting stars from one point (the page ``meteorradiant``): the figures its texts state, the paths against one another in space and in the
picture, and the night's clock."""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import meteor_radiant as engine
from staunlabor.domain.experiments.meteor_radiant import (
    Setup,
    apart_deg,
    figures,
    paths,
    picture,
    star,
    streaks,
    sun_ra_deg,
)

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/meteorradiant"


def way(path):
    """A path's direction, back along it, of length one."""
    parts = [a - b for a, b in zip(path.start, path.end, strict=True)]
    return [p / math.hypot(*parts) for p in parts]


@pytest.mark.parametrize("hours", [-3, -1.25, 0, 2, 3])
def test_side_by_side_every_path_runs_along_the_same_direction_and_glows_from_100_to_80_km(hours):
    setup = Setup(hours=hours)
    radiant = star(48, 58, hours)
    for path in paths(setup):
        assert way(path) == pytest.approx(radiant, abs=1e-9)
        assert (path.start[2], path.end[2]) == (100, 80)
        assert math.dist(path.start, path.end) == pytest.approx(figures(setup).trail_km)


@pytest.mark.parametrize(("hours", "look"), [*itertools.product((-3, 0, 2, 3), range(0, 360, 30))])
def test_drawn_on_backwards_every_streak_runs_through_the_radiant(hours, look):
    right, over, ahead = engine._seen_by_camera(star(48, 58, hours), look)
    for streak in streaks(Setup(hours=hours, look_deg=look)):
        (x, y), (dx, dy) = streak.start, streak.back
        # The radiant's place, even where it lies behind the camera: on the line through the streak.
        assert (right - x * ahead) * dy == pytest.approx((over - y * ahead) * dx, abs=1e-9)
        # And the way back is the way from the end to the start.
        assert (streak.start[0] - streak.end[0]) * dx + (streak.start[1] - streak.end[1]) * dy > 0


def test_flying_any_way_the_streaks_have_no_common_point():
    """The streaks' lines miss the point that comes nearest to all of them by far more than rounding."""
    setup = Setup(flight="any")
    rows = [(s.start, s.back) for s in streaks(setup)]
    normals = [(-dy, dx, -dy * x + dx * y) for (x, y), (dx, dy) in rows]
    aa, ab, bb = (sum(n[i] * n[j] for n in normals) for i, j in ((0, 0), (0, 1), (1, 1)))
    ac, bc = (sum(n[i] * n[2] for n in normals) for i in (0, 1))
    x, y = (ac * bb - bc * ab) / (aa * bb - ab * ab), (bc * aa - ac * ab) / (aa * bb - ab * ab)
    misses = [abs(a * x + b * y - c) for a, b, c in normals]
    assert sum(miss > 0.1 for miss in misses) > len(misses) / 2
    assert len(paths(setup)) == len(paths(Setup()))


def test_the_page_opens_with_82_perseids_from_a_point_56_degrees_high_in_the_north_east():
    now = figures(Setup())
    assert now.count == round(now.rate_h) == 82
    assert round(now.height_deg) == 56
    assert round(now.azimuth_deg) == 51
    assert now.where == "in"
    assert round(now.trail_km) == 24
    assert round(now.flight_s, 2) == 0.41


def test_the_point_climbs_through_the_night_and_the_number_with_it():
    assert [figures(Setup(hours=h)).count for h in (-2, 0, 2)] == [46, 65, 82]
    assert round(figures(Setup(hours=-2)).height_deg) == 28
    heights = [figures(Setup(hours=h / 4)).height_deg for h in range(-12, 13)]
    assert heights == sorted(heights)
    assert heights[0] > 22


def test_at_47_degrees_north_the_radiant_never_sets():
    assert min(star(48, 58, h / 10)[2] for h in range(240)) > math.sin(math.radians(14.9))


def test_a_brighter_sky_takes_most_of_them():
    assert [figures(Setup(limit_mag=m)).count for m in (6.5, 5, 4)] == [82, 25, 11]
    assert figures(Setup(limit_mag=3, hours=-3)).count == 2


def test_far_back_along_its_path_a_meteor_is_seen_ever_nearer_to_the_radiant():
    assert [round(apart_deg(100, s), 1) for s in (100, 200, 400, 1000, 10000)] == [45, 26.6, 14, 5.7, 0.6]
    for wrong in ((0, 1), (1, 0), (math.inf, 1), (1, math.nan)):
        with pytest.raises(ValueError, match="more than naught"):
            apart_deg(*wrong)


def test_near_the_radiant_a_streak_is_short():
    """The nearer a path's middle is seen to the radiant, the smaller the angle it covers, at the same distance from the eye."""
    radiant = star(48, 58, 0)
    middle = [100 * v for v in radiant]
    side = (-radiant[1], radiant[0], 0)
    covered = []
    for off in (10, 30, 60, 90):
        by = math.radians(off)
        on = [m * math.cos(by) + 100 * s * math.sin(by) / math.hypot(*side) for m, s in zip(middle, side, strict=True)]
        ends = [[o + sign * 10 * r for o, r in zip(on, radiant, strict=True)] for sign in (1, -1)]
        dot = sum(a * b for a, b in zip(*ends, strict=True)) / math.hypot(*ends[0]) / math.hypot(*ends[1])
        covered.append(math.degrees(math.acos(dot)))
    assert covered == sorted(covered)
    assert covered[0] < covered[-1] / 5


def test_the_camera_sees_the_radiant_where_it_looks_and_not_behind_it():
    assert picture(star(48, 58, 0), 50) is not None
    assert figures(Setup(look_deg=230)).where == "outside"
    assert figures(Setup(hours=-3, look_deg=205)).where == "behind"
    # Straight ahead, 38 degrees high towards the east, is the picture's middle.
    high = math.radians(38)
    assert picture((0, math.cos(high), math.sin(high)), 90) == pytest.approx((0, 0), abs=1e-12)


def test_solar_midnight_and_the_dark_of_the_night():
    """The sky is fully dark, the Sun 18 degrees below the horizon, from about 21:15 to 2:45 by the Sun; Swiss summer time is then about
    an hour and a half ahead: 15 degrees less 8 of longitude, the summer hour, and the Sun five minutes late."""
    dec = math.asin(math.sin(math.radians(23.4)) * math.sin(math.radians(140)))
    lat = math.radians(47)
    dark = math.acos((math.sin(math.radians(-18)) - math.sin(lat) * math.sin(dec)) / (math.cos(lat) * math.cos(dec)))
    assert 12 - math.degrees(dark) / 15 == pytest.approx(2.75, abs=0.05)
    # The mean Sun's longitude from the true one: the Earth's orbit, eccentricity 0.0167, nearest to the Sun at 283 degrees.
    mean = 140 - math.degrees(2 * 0.0167 * math.sin(math.radians(140 - 283)))
    late_min = 4 * (sun_ra_deg() - mean)
    assert 4 < late_min < 6
    assert (4 * (15 - 8) + 60 + late_min) / 60 == pytest.approx(1.5, abs=0.1)


@pytest.mark.parametrize(
    ("wrong", "says"),
    [
        ({"hours": 3.1}, "hour is -3 to 3"),
        ({"hours": math.nan}, "hour is -3 to 3"),
        ({"look_deg": -1}, "0 to 360"),
        ({"limit_mag": 7}, "3 to 6.5"),
        ({"flight": "round"}, "parallel or any"),
    ],
)
def test_a_night_out_of_its_bounds_is_refused(wrong, says):
    with pytest.raises(ValueError, match=says):
        Setup(**wrong)


def test_every_check_case_holds():
    found = {r.key: r for r in results("meteorradiant")}
    assert list(found) == ["crossing", "midnight", "thirty", "brighter", "flight", "far_back"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert found["crossing"].measured == pytest.approx(55.5717, abs=1e-4)
    assert found["midnight"].measured == pytest.approx(40.3875, abs=1e-4)


@pytest.mark.parametrize(
    ("place", "words"),
    [
        (("sweet", "rate"), ("46", "82")),
        (("sweet", "sky"), ("6.5", "82", "25")),
        (("sweet", "back"), ("45", "5.7", "0.6")),
        (("model", "layer"), ("24 km", "0.41 s", "100", "80")),
        (("model", "height"), ("28", "56")),
        (("play", "hours_hint"), ("21:15", "2:45")),
    ],
)
def test_the_texts_state_the_engines_figures(place, words):
    text = (LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    said = json.loads(text)["experiments"]["meteorradiant"][place[0]][place[1]]
    for word in words:
        assert word in said
