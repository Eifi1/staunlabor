"""The ring round the Sun: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the ring's edge in yellow, red and violet, how little it matters how a
crystal is turned, how much of the light lies near the edge and how far the rest reaches, where the mock suns stand and from which
height of the Sun there are none; the least turn against a search, the light through the cross-section against rays sent through a
hexagon; the drawn crystals against the sums; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import halo_figures, halo_glints
from staunlabor.domain.experiments import ice_halo as e

pytestmark = pytest.mark.unit

PAGE = e.Setup()
FLAT = replace(PAGE, kind="flat")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/halo"
#: How far outside the ring the mock suns stand, degrees, by the Sun's height: German Wikipedia, "Nebensonne", after Häckel ("bei 30°
#: Sonnenhöhe drei Grad und bei 50° Sonnenhöhe fast elf Grad").
OUTSIDE_DEG = {30.0: 3.0, 50.0: 11.0}
#: The Arbeitskreis Meteore's table, whole degrees: the mock suns' distance by the Sun's height.
TABLE_DEG = {0.0: 22, 10.0: 22, 20.0: 23, 30.0: 25, 40.0: 28, 50.0: 32, 60.0: 45}


def test_the_page_opens_with_a_crystal_that_could_turn_yellow_light_less():
    f = halo_figures(PAGE)
    assert (PAGE.kind, PAGE.incidence_deg, PAGE.sun_deg, PAGE.nm) == ("tumbling", 60.0, 30.0, 580.0)
    assert (f"{f.index:.2f}", f"{f.away_deg:.1f}", f"{f.nearest_deg:.1f}") == ("1.31", "24.7", "21.8")
    assert (f"{f.steady_deg:.1f}", f"{f.first_deg:.1f}", f"{f.farthest_deg:.0f}") == ("40.9", "13.5", "50")


def test_the_least_turn_is_the_symmetrical_way_with_30_degrees_inside():
    turned = [i / 100 + (e.leaves(1.31, i / 100) or 999) - 60 for i in range(1400, 9000)]
    f = halo_figures(PAGE)
    assert min(turned) == pytest.approx(f.nearest_deg, abs=1e-5)
    assert (1400 + turned.index(min(turned))) / 100 == pytest.approx(f.steady_deg, abs=0.02)
    # Before the least it falls, after it it rises.
    at = turned.index(min(turned))
    assert turned[:at] == sorted(turned[:at], reverse=True) and turned[at:] == sorted(turned[at:])
    least = halo_figures(replace(PAGE, incidence_deg=f.steady_deg))
    assert least.inside_deg == pytest.approx(30) and least.leaves_deg == pytest.approx(f.steady_deg)
    # The way back: the two angles exchanged, the turn the same.
    assert e.leaves(1.31, e.leaves(1.31, 60.0)) == pytest.approx(60.0)


def test_red_begins_at_21_6_and_violet_at_22_6_degrees():
    f = halo_figures(PAGE)
    assert (f"{f.red_deg:.1f}", f"{f.violet_deg:.1f}") == ("21.6", "22.6")
    edges = [halo_figures(replace(PAGE, nm=float(nm))).nearest_deg for nm in range(400, 701, 10)]
    assert edges == sorted(edges, reverse=True)


def test_between_31_and_52_degrees_the_turn_changes_by_at_most_one():
    f = halo_figures(PAGE)
    low, high = f.little_deg
    assert low < 31 and high > 52 and (f"{low:.0f}", f"{high:.0f}") == ("31", "52")
    for i in (31.0, 35.0, 41.0, 47.0, 52.0):
        assert halo_figures(replace(PAGE, incidence_deg=i)).away_deg <= f.nearest_deg + 1
    for i in (30.0, 53.0):
        assert halo_figures(replace(PAGE, incidence_deg=i)).away_deg > f.nearest_deg + 1


def test_43_percent_of_the_yellow_light_lies_within_3_degrees_of_the_edge():
    assert e.NEAR_DEG == 3
    f = halo_figures(PAGE)
    assert f"{100 * f.near:.0f}" == "43"
    # The crystals drawn by lot say the same, within three standard errors.
    found = halo_glints("tumbling", 30.0, 7, 3000)
    close = sum(math.hypot(g.right_deg, g.up_deg) <= e.nearest(e.index_at(g.nm), 0.0) + 3 for g in found) / 3000
    assert close == pytest.approx(f.near, abs=3 * math.sqrt(0.43 * 0.57 / 3000))


def test_tumbling_crystals_turn_light_by_22_to_50_degrees_and_never_less():
    f = halo_figures(PAGE)
    sent = [e._sent(1.31, tilt / 10, i / 2) for tilt in range(0, 608) for i in range(180)]
    turned = [s[0] for s in sent if s is not None]
    assert min(turned) >= f.nearest_deg - 1e-9
    assert max(turned) <= f.farthest_deg
    # The furthest comes from light that only just passes: at the limiting tilt, grazing both faces.
    assert e._sent(1.31, 60.753, 89.95)[0] == pytest.approx(f.farthest_deg, abs=0.15)
    # No light at all from where Bravais' index passes 2.
    assert all(e._sent(1.31, 60.8, i / 2) is None for i in range(180))
    found = halo_glints("tumbling", 30.0, 22, 3000)
    assert len(found) == 3000
    assert min(math.hypot(g.right_deg, g.up_deg) for g in found) > 21.6


def test_the_crystal_in_hand_reaches_only_42_5_degrees_and_one_in_its_plane_never_past_43_5():
    assert f"{halo_figures(replace(FLAT, sun_deg=0.0)).farthest_deg:.1f}" == "43.5"
    assert f"{halo_figures(replace(PAGE, incidence_deg=89.0)).away_deg:.1f}" == "42.5"


def test_the_ring_does_not_ask_how_high_the_sun_stands():
    found = [halo_figures(replace(PAGE, sun_deg=sun)) for sun in (0.0, 30.0, 70.0)]
    assert found[0] == found[1] == found[2]
    # And it is round: as many crystals above as below, left as right.
    glints = halo_glints("tumbling", 30.0, 22, 3000)
    for side in (sum(g.right_deg > 0 for g in glints), sum(g.up_deg > 0 for g in glints)):
        assert side == pytest.approx(1500, abs=3 * math.sqrt(750))


def test_the_mock_suns_stand_where_the_tables_have_them():
    ring = halo_figures(PAGE).nearest_deg
    assert halo_figures(replace(FLAT, sun_deg=0.0)).nearest_deg == pytest.approx(ring)
    at = {sun: halo_figures(replace(FLAT, sun_deg=sun)).nearest_deg for sun in TABLE_DEG}
    assert {sun: round(deg) for sun, deg in at.items()} == TABLE_DEG
    for sun, outside in OUTSIDE_DEG.items():
        assert at[sun] - ring == pytest.approx(outside, abs=0.5)
    assert (f"{at[30.0]:.1f}", f"{at[40.0]:.1f}") == ("24.8", "27.6")
    assert f"{at[10.0] - ring:.1f}" == "0.3"


def test_from_about_61_degrees_on_there_are_none():
    f = halo_figures(replace(FLAT, sun_deg=61.0))
    assert f"{f.highest_deg:.1f}" == "60.8" and f.bravais > 2
    assert (f.nearest_deg, f.steady_deg, f.first_deg, f.farthest_deg, f.near, f.little_deg) == (None,) * 6
    assert (f.red_deg, f.violet_deg) == (None, None)
    assert halo_glints("flat", 61.0, 22, 100) == []
    assert halo_figures(replace(FLAT, sun_deg=60.0)).bravais < 2
    # Just below the limit violet has gone and red still comes.
    f = halo_figures(replace(FLAT, sun_deg=60.5))
    assert f.red_deg is not None and f.violet_deg is None


def test_flat_crystals_glint_beside_the_sun_at_its_height():
    for sun in (0.0, 30.0, 50.0):
        for g in halo_glints("flat", sun, 22, 200):
            far = math.radians(math.hypot(g.right_deg, g.up_deg))
            up = g.up_deg / math.degrees(far)
            height = math.asin(
                math.sin(math.radians(sun)) * math.cos(far) + math.cos(math.radians(sun)) * math.sin(far) * up
            )
            assert math.degrees(height) == pytest.approx(sun, abs=1e-9)
            assert math.degrees(far) >= e.nearest(e.index_at(g.nm), sun) - 1e-9


def test_the_button_s_whole_degree_stands_at_the_edge_for_every_sun():
    for sun in range(0, 61):
        f = halo_figures(replace(FLAT, sun_deg=float(sun)))
        steady = float(round(f.steady_deg))
        met = halo_figures(replace(FLAT, sun_deg=float(sun), incidence_deg=steady))
        assert met.away_deg is not None and met.away_deg - f.nearest_deg < 0.05, sun


@pytest.mark.parametrize("incidence", [15.0, 25.0, 40.9, 60.0, 80.0])
def test_the_share_that_meets_the_second_face_is_that_of_rays_sent_through_a_hexagon(incidence: float):
    """Rays into one face of a hexagon of side 1, spread evenly over it: how many meet the face but one after it."""
    inside = math.asin(math.sin(math.radians(incidence)) / 1.31)
    corners = [(math.cos(math.radians(60 * k)), math.sin(math.radians(60 * k))) for k in range(6)]

    def meets(start: tuple[float, float], way: tuple[float, float]) -> int:
        """Which side, from corner k to k + 1, the ray from the first side meets."""
        best, side = math.inf, -1
        for k in range(1, 6):
            (ax, ay), (bx, by) = corners[k], corners[(k + 1) % 6]
            ex, ey = bx - ax, by - ay
            cross = way[0] * ey - way[1] * ex
            if abs(cross) < 1e-12:
                continue
            far = ((ax - start[0]) * ey - (ay - start[1]) * ex) / cross
            if 1e-12 < far < best:
                best, side = far, k
        return side

    # The side from corner 0 to corner 1 looks outward at 30°, so its upright into the crystal points to 210°.
    upright = math.radians(210.0)
    way = (
        (math.cos(upright + inside), math.sin(upright + inside)),
        (math.cos(upright - inside), math.sin(upright - inside)),
    )
    met = []
    for direction, target in ((way[0], 4), (way[1], 2)):
        hits = sum(
            meets((1 + (k + 0.5) / 4000 * (corners[1][0] - 1), (k + 0.5) / 4000 * corners[1][1]), direction) == target
            for k in range(4000)
        )
        met.append(hits / 4000)
    share = halo_figures(replace(PAGE, incidence_deg=incidence)).share
    # Either way round the crystal, for which the second face lies left or right.
    assert met == pytest.approx([share, share], abs=1e-3)


def test_the_index_is_the_table_s_and_straight_between():
    assert (len(e.ICE_INDEX), e.index_at(400.0), e.index_at(580.0), e.index_at(700.0)) == (31, 1.3194, 1.31, 1.3069)
    assert e.index_at(435.0) == pytest.approx((1.3170 + 1.3163) / 2)


def test_the_sums_run_over_180_angles_and_60_tilts_and_3000_crystals_are_drawn():
    assert (e.TURNS, e.TILTS, e.MOST_GLINTS) == (180, 60, 3000)


def test_every_language_has_the_page_s_figures():
    paths = sorted(LOCALES.glob("*.json"))
    assert len(paths) == 7
    for path in paths:
        words = json.loads(path.read_text(encoding="utf-8"))["experiments"]["halo"]
        text = json.dumps(words, ensure_ascii=False).replace("\u00a0", " ").replace(",", ".")
        for figure in (
            "21.8°",
            "40.9°",
            "21.6°",
            "22.6°",
            "31°",
            "52°",
            "43",
            "50°",
            "24.8°",
            "27.6°",
            "61°",
            "1.31",
            "3000",
        ):
            assert figure in text, (path.stem, figure)


def test_what_does_not_exist_is_refused():
    refused = (
        ({"kind": "upright"}, "tumbling or flat"),
        ({"incidence_deg": -1.0}, "0 to 89 degrees"),
        ({"incidence_deg": 90.0}, "0 to 89 degrees"),
        ({"incidence_deg": math.nan}, "0 to 89 degrees"),
        ({"sun_deg": 71.0}, "0 to 70 degrees high"),
        ({"nm": 399.0}, "400 to 700 nm"),
    )
    for change, says in refused:
        with pytest.raises(ValueError, match=says):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="at most 3000"):
        halo_glints("tumbling", 0.0, 1, 3001)


def test_the_checks_hold():
    found = {result.key: result for result in results("halo")}
    assert list(found) == ["ring", "red", "reach", "dogs", "none", "through"]
    assert [key for key, result in found.items() if result.derived] == ["through"]
    assert f"{found['through'].expected:.1f}" == "25.8"
