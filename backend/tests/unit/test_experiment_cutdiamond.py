"""Why a brilliant sparkles (the page ``cutdiamond``): the figures its texts state, against closed forms and against the sources' numbers.

Every figure in the page's sentences is asserted here: the critical angles, the way of a vertical ray, the shares at the front by cut, lamp and
stone, the colours' spread, what the surface throws back; the refusals; the check cases.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cutdiamond_figures as figures
from staunlabor.domain.experiments import cutdiamond_marked as marked
from staunlabor.domain.experiments import cutdiamond_mean_front as mean_front
from staunlabor.domain.experiments.brilliant_cut import (
    CROWN_DEG,
    LAMPS_DEG,
    LIGHT_DEG,
    PAVILION_DEG,
    RED_NM,
    SODIUM_NM,
    STONES,
    TABLE,
    VIOLET_NM,
    Setup,
    _shares,
    facets,
    index_at,
)

pytestmark = pytest.mark.unit

#: Tolkowsky's angle for the pavilion, 40° 45'.
TOLKOWSKY = 40.75


def percent(share: float) -> int:
    return round(100 * share)


def everywhere(stone: str, pavilion_deg: float) -> float:
    """The share at the front with equal light from every direction above, a lamp every five degrees."""
    n = index_at(stone, SODIUM_NM)
    parts = [_shares(facets(pavilion_deg), lamp, n) for lamp in range(-85, 86, 5)]
    return sum(p[1] for p in parts) / sum(p[0] for p in parts)


def test_the_section_is_tolkowskys():
    assert (TABLE, CROWN_DEG) == (0.53, 34.5)
    table, right, _, low, _ = facets(TOLKOWSKY)
    assert round(100 * table.y1, 1) in (16.1, 16.2)
    assert round(-100 * low.y1, 1) == 43.1
    assert math.isclose(math.degrees(math.atan2(right.nx, right.ny)), 34.5)


def test_every_facet_carries_its_ends_and_points_away_from_the_middle():
    for pavilion in (30.0, TOLKOWSKY, 55.0):
        for f in facets(pavilion):
            assert math.isclose(f.nx**2 + f.ny**2, 1)
            for x, y in ((f.x1, f.y1), (f.x2, f.y2)):
                assert math.isclose(x * f.nx + y * f.ny, f.offset, abs_tol=1e-12)
            assert f.offset > 0


@pytest.mark.parametrize(("stone", "critical"), [("diamond", 24.4), ("zirconia", 27.7), ("glass", 41.1)])
def test_the_critical_angle_of_each_stone(stone, critical):
    assert round(figures(Setup(stone=stone)).critical_deg, 1) == critical


def test_the_index_goes_through_the_sodium_line_and_the_spread():
    for stone, (n, spread) in STONES.items():
        assert index_at(stone, SODIUM_NM) == n
        assert math.isclose(index_at(stone, VIOLET_NM) - index_at(stone, RED_NM), spread)
    assert {stone: spread for stone, (_, spread) in STONES.items()} == {
        "diamond": 0.044,
        "zirconia": 0.060,
        "glass": 0.019,
    }


def test_a_vertical_ray_meets_the_back_at_the_pavilions_angle_and_then_at_180_less_three_of_it():
    for pavilion in (36.0, TOLKOWSKY, 47.0, 53.0):
        f = figures(Setup(pavilion_deg=pavilion))
        assert math.isclose(f.first_deg, pavilion)
        assert math.isclose(f.second_deg, 180 - 3 * pavilion)
    f = figures(Setup())
    assert (f.first_deg, round(f.second_deg, 2)) == (TOLKOWSKY, 57.75)
    # The second facet lets a vertical ray out beyond this angle.
    assert round((180 - f.critical_deg) / 3, 1) == 51.9


def test_at_tolkowskys_angle_it_arrives_at_17_degrees_and_leaves_at_45_through_the_table():
    third = marked(Setup(), SODIUM_NM).hits[2]
    assert third.facet == 0
    assert round(third.angle_deg) == 17
    f = figures(Setup())
    assert (f.exit_hit, f.exit_front, round(f.out_deg)) == (3, True, 45)


def test_red_and_violet_part_by_one_degree_in_diamond_and_more_in_zirconia():
    spread = {stone: figures(Setup(stone=stone)).spread_deg for stone in ("diamond", "zirconia")}
    assert round(spread["diamond"], 2) == 1.05
    assert round(spread["zirconia"], 2) == 1.30


def test_red_and_violet_leave_diamond_a_degree_apart_by_their_own_indices():
    indices = [index_at("diamond", nm) for nm in (VIOLET_NM, RED_NM)]
    assert [f"{n:.3f}" for n in indices] == ["2.451", "2.407"]
    # Both arrive at 17° and leave by Snell's law.
    leaves = [math.degrees(math.asin(n * math.sin(math.radians(17)))) for n in indices]
    assert [round(deg, 1) for deg in leaves] == [45.8, 44.7]


def test_the_table_lets_vertical_light_out_from_38_9_degrees():
    # It comes back to the table at 180° − 4α, which must stay below the critical angle; at 45° it is straight on.
    assert round((180 - figures(Setup()).critical_deg) / 4, 1) == 38.9


def test_the_spread_is_none_where_a_colour_does_not_leave():
    # A vertical ray meets glass at 40.75°: yellow still gets out there, just below its critical angle, violet no longer.
    vertical = Setup(stone="glass")
    red, violet = (marked(vertical, nm).hits[0] for nm in (RED_NM, VIOLET_NM))
    assert red.leaves > 0 and violet.leaves == 0
    f = figures(vertical)
    assert (f.exit_hit, f.exit_front, f.spread_deg) == (1, False, None)


def test_all_the_light_is_accounted_for():
    for stone in STONES:
        for pavilion in (30.0, 36.5, TOLKOWSKY, 46.0, 55.0):
            for lamp in (-50.0, -20.0, 0.0, 13.0, 42.75):
                f = figures(Setup(pavilion, lamp, stone))
                assert f.front + f.bottom + f.gloss == pytest.approx(1, abs=0.001)


def test_a_lamp_on_the_left_does_what_one_on_the_right_does():
    for lamp in (7.0, 31.0):
        left, right = figures(Setup(light_deg=-lamp)), figures(Setup(light_deg=lamp))
        assert left.front == pytest.approx(right.front, abs=1e-9)
        assert left.gloss == pytest.approx(right.gloss, abs=1e-9)


def test_the_surface_throws_back_a_sixth_of_vertical_light_on_diamond_and_little_on_glass():
    for stone, share in (("diamond", 17), ("glass", 4)):
        n = STONES[stone][0]
        assert percent(((n - 1) / (n + 1)) ** 2) == share
        assert percent(marked(Setup(stone=stone), SODIUM_NM).gloss) == share
    # Over the whole crown as much, its sides included.
    assert percent(figures(Setup()).gloss) == 17


@pytest.mark.parametrize(("pavilion", "share"), [(30.0, 50), (TOLKOWSKY, 71), (50.0, 43), (55.0, 22)])
def test_too_flat_and_too_deep_send_less_back_to_the_front(pavilion, share):
    assert percent(mean_front("diamond", pavilion)) == share


def test_the_front_gets_two_thirds_and_more_over_a_band_of_cuts_and_no_half_at_46():
    assert all(mean_front("diamond", a) > 0.63 for a in range(33, 44))
    assert all(mean_front("diamond", a) < 0.5 for a in range(46, 56))
    # The model's own best lies a little above Tolkowsky's angle, and not by much.
    best = max(range(30, 56), key=lambda a: mean_front("diamond", a))
    assert best == 42
    assert mean_front("diamond", best) - mean_front("diamond", TOLKOWSKY) < 0.02


def test_too_flat_leaks_at_the_first_facet_and_too_deep_at_the_second():
    flat = figures(Setup(pavilion_deg=30.0, light_deg=15.0))
    assert (round(flat.first_deg, 1), flat.exit_hit, flat.exit_front) == (23.9, 1, False)
    # Most of what got in.
    assert flat.exit_share > 0.6 * (1 - marked(Setup(pavilion_deg=30.0, light_deg=15.0), SODIUM_NM).gloss)
    deep = figures(Setup(pavilion_deg=52.0))
    assert deep.first_deg > deep.critical_deg
    assert (round(deep.second_deg, 1), deep.exit_hit, deep.exit_front) == (24.0, 2, False)


def test_glass_in_the_same_cut_sends_back_far_less_once_the_lamp_leans():
    assert percent(mean_front("glass", TOLKOWSKY)) == 45
    assert [percent(figures(Setup(light_deg=lamp, stone="glass")).front) for lamp in (0.0, 20.0)] == [67, 25]
    assert [percent(figures(Setup(light_deg=lamp)).front) for lamp in (0.0, 20.0)] == [75, 64]


def test_light_from_everywhere_evens_the_cuts_out():
    assert percent(everywhere("diamond", TOLKOWSKY)) == 45
    assert percent(everywhere("diamond", 50.0)) == 34


def test_the_curve_is_the_mean_over_eleven_lamps():
    lamps = [sign * lamp for lamp in LAMPS_DEG for sign in ((1,) if lamp == 0 else (1, -1))]
    assert (len(lamps), min(lamps), max(lamps)) == (11, -20, 20)
    parts = [_shares(facets(37.0), lamp, index_at("diamond", SODIUM_NM)) for lamp in lamps]
    assert mean_front("diamond", 37.0) == pytest.approx(sum(p[1] for p in parts) / sum(p[0] for p in parts))


@pytest.mark.parametrize(
    "wrong",
    [
        {"pavilion_deg": PAVILION_DEG[0] - 1},
        {"pavilion_deg": PAVILION_DEG[1] + 1},
        {"pavilion_deg": math.nan},
        {"light_deg": LIGHT_DEG[0] - 1},
        {"light_deg": math.inf},
        {"stone": "ruby"},
    ],
)
def test_it_refuses_what_the_page_cannot_ask(wrong):
    with pytest.raises(ValueError, match="must be"):
        Setup(**wrong)


def test_the_check_cases_hold():
    found = results("cutdiamond")
    assert [r.key for r in found] == ["critical", "height", "second", "leaving", "leak", "spread"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["spread"]
