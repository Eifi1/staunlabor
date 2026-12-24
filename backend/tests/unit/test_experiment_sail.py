"""Against the wind in a zigzag, against the physics its page states.

Every figure of the page's sentences is asserted here: the keelboat's start, its best course and the zone it
cannot reach; the sail too tight and too loose; the keel that costs more the slower the boat; the ice yacht,
faster than the wind; the course theorem and the rule it gives; the speeds beside the ORC's J/24 and Dill's
DN; the coefficients' sources; the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import sail_figures
from staunlabor.domain.experiments import upwind_sailing as u

pytestmark = pytest.mark.unit

PAGE = u.Boat()
KNOT = 1852 / 3600
#: The ORC's J/24 in 6, 10 and 14 knots (GRE/GBR4199): to windward, and across the wind, knots.
J24 = {6: (3.01, 4.87), 10: (4.03, 6.12), 14: (4.38, 6.61)}


def steady_ratio(course_deg: float, beta_deg: float) -> float:
    """``sin(γ − β)/sin β``, the wind triangle: the speed in winds if the felt wind stands at ``beta_deg``."""
    return max(0.0, math.sin(math.radians(course_deg - beta_deg)) / math.sin(math.radians(beta_deg)))


def steady_course(beta_deg: float) -> float:
    """``45° + β/2``: the best course to windward of a craft that keeps ``beta_deg`` on every course."""
    return 45 + beta_deg / 2


def test_the_page_starts_at_60_degrees_and_makes_3_3_metres_a_second_1_7_of_them_to_windward():
    f = sail_figures(PAGE)
    assert (PAGE.craft, PAGE.wind_m_s, PAGE.course_deg, PAGE.boom_deg) == ("keelboat", 5.0, 60.0, 25.0)
    assert [f"{x:.1f}" for x in (f.speed_m_s, f.windward_m_s, f.apparent_m_s)] == ["3.3", "1.7", "7.3"]
    assert f"{f.apparent_deg:.0f}" == "37" and f.state == "pulls"
    # 1.2 kN across the felt wind; 0.56 kN of it push ahead, 1.1 kN to the side, twice as much.
    assert [f"{x / 1000:.2f}" for x in (f.lift_n, f.drive_n, f.side_n)] == ["1.22", "0.56", "1.11"]
    assert f.way_m == pytest.approx(600) and f"{f.time_s:.0f}" == "180"


def test_the_best_way_to_windward_is_42_degrees_404_metres_and_2_minutes_18_seconds():
    best = u.courses("keelboat", 5.0).best
    assert (best.course_deg, best.boom_deg) == (42.0, 0.0) and f"{best.speed_m_s:.1f}" == "2.9"
    f = sail_figures(replace(PAGE, course_deg=42.0, boom_deg=0.0))
    assert f"{f.windward_m_s:.1f}" == "2.2" and f"{f.way_m:.0f}" == "404" and f"{f.time_s:.0f}" == "138"
    # The trick's three courses, each with its best sail: way and time to the buoy.
    ways = {}
    for course in (30.0, 42.0, 60.0):
        trim = u.best_boom("keelboat", 5.0, course)
        there = sail_figures(replace(PAGE, course_deg=course, boom_deg=trim.boom_deg))
        ways[course] = (round(there.way_m), round(there.time_s))
    assert ways == {30.0: (346, 169), 42.0: (404, 138), 60.0: (600, 176)}
    # Closer to the wind the way is shorter and takes longer; so does a course further off it.
    for course in (32.0, 55.0):
        trim = u.best_boom("keelboat", 5.0, course)
        assert u.to_windward(course, trim.speed_m_s) < 2.0
    closer = u.best_boom("keelboat", 5.0, 30.0)
    assert closer.speed_m_s < 2.1 and u.MARK_M / math.cos(math.radians(30)) < f.way_m


def test_no_course_closer_than_28_degrees_and_the_keel_is_the_reason():
    assert u.best_boom("keelboat", 5.0, 27.0).speed_m_s == 0
    assert u.best_boom("keelboat", 5.0, 28.0).speed_m_s > 0
    assert {
        next(c for c in range(20, 40) if u.best_boom("keelboat", w, float(c)).speed_m_s > 0) for w in (2, 5, 8)
    } == {
        27,
        28,
    }
    # At rest the sail does push ahead at 20 degrees; but a slow keel pays more for the side than it pushes.
    still = u.balance(u.Boat("keelboat", 5.0, 20.0, 8.0), 0.0)
    assert still.drive_n > 0
    price = [u.resistance("keelboat", v, 1000.0) for v in (0.5, 1.0, 2.0)]
    assert price[0] > price[1] > price[2]
    # Without a keel the water only drags straight back, 90 degrees: with it no course reaches to windward.
    assert all(steady_ratio(course, 90 + 10) == 0 for course in range(0, 100))


def test_the_sail_too_tight_stalls_too_loose_flutters_and_both_cost_speed():
    best = u.best_boom("keelboat", 5.0, 60.0)
    assert best.boom_deg == 9 and f"{best.speed_m_s:.1f}" == "3.4"
    tight, loose = (sail_figures(replace(PAGE, boom_deg=b)) for b in (0.0, 40.0))
    assert tight.state == "stalled" and f"{tight.speed_m_s:.1f}" == "2.5"
    assert loose.state == "pulls" and f"{loose.speed_m_s:.1f}" == "2.2"
    out = sail_figures(replace(PAGE, boom_deg=60.0))
    assert out.state == "flutters" and out.lift_n == 0 and out.speed_m_s == 0 and out.hull_deg is None
    assert out.time_s is None and out.apparent_deg == pytest.approx(60)


def test_before_the_wind_no_craft_is_faster_than_it_and_the_keelboat_is_half_as_fast():
    f = sail_figures(u.Boat("keelboat", 5.0, 180.0, 88.0))
    assert f"{f.ratio:.2f}" == "0.49" and f.state == "stalled"
    fastest = max(u.courses("keelboat", 5.0).trims, key=lambda trim: trim.speed_m_s)
    assert 80 <= fastest.course_deg <= 90 and f"{fastest.speed_m_s:.1f}" == "3.6"
    for craft in ("keelboat", "iceboat"):
        assert all(u.best_boom(craft, w, 180.0).speed_m_s < w for w in (2.0, 5.0, 8.0))


def test_a_keelboat_goes_as_fast_as_a_light_wind():
    # Dill: "on water the average keelboat is capable of roughly 1:1 in light winds".
    ratio = {w: max(t.speed_m_s for t in u.courses("keelboat", w).trims) / w for w in (2.0, 5.0, 8.0)}
    assert f"{ratio[2.0]:.1f}" == "1.1" and f"{ratio[5.0]:.1f}" == "0.7" and f"{ratio[8.0]:.1f}" == "0.5"


def test_the_ice_yacht_goes_three_times_as_fast_as_the_wind_to_windward_and_five_times_across():
    found = u.courses("iceboat", 5.0)
    assert (found.best.course_deg, found.best.boom_deg) == (52.0, 0.0)
    f = sail_figures(u.Boat("iceboat", 5.0, 52.0, 0.0))
    assert f"{f.speed_m_s:.0f}" == "16" and f"{f.ratio:.1f}" == "3.2" and f"{f.windward_m_s:.1f}" == "9.9"
    assert f"{f.apparent_deg:.0f}" == "12" and f"{f.apparent_m_s:.1f}" == "19.5" and f"{f.time_s:.0f}" == "30"
    assert f"{max(t.speed_m_s for t in found.trims) / 5:.1f}" == "5.0"
    # The runners hold back with 12 N and take 1.7 kN from the side.
    assert f"{f.drive_n:.0f}" == "12" and f"{f.side_n / 1000:.1f}" == "1.7"
    # The windage is set so that this comes to three in 10 mph; Dill: 30 mph upwind, 40 mph downwind.
    ten = 4.4704
    assert u.courses("iceboat", ten).best.speed_m_s / ten == pytest.approx(3, rel=0.06)
    # Dill: β "is rarely more than 20 degrees".
    assert all(sail_figures(u.Boat("iceboat", 5.0, c, 0.0)).apparent_deg < 20 for c in range(30, 156, 5))


def test_the_felt_wind_grows_against_and_across_the_wind_and_first_weakens_from_behind():
    speeds = [v / 10 for v in range(31)]
    for course in (0.0, 30.0, 60.0, 90.0):
        felt = [u.apparent(5.0, course, v) for v in speeds]
        assert all(a[0] < b[0] and a[1] >= b[1] for a, b in itertools.pairwise(felt))
    for course, winds in ((120.0, "4.33"), (140.0, "3.48"), (180.0, "2.50")):
        felt = [u.apparent(5.0, course, v)[0] for v in speeds[:26]]
        assert all(a > b for a, b in itertools.pairwise(felt)) and f"{felt[-1]:.2f}" == winds


def test_the_ice_yachts_push_to_the_side_is_more_than_its_weight_which_only_a_craft_that_cannot_tip_bears():
    assert sail_figures(u.Boat("iceboat", 5.0, 52.0, 0.0)).side_n > u.ICE_KG * u.G0


def test_the_felt_winds_angle_is_the_sails_and_the_hulls_together():
    for craft in ("keelboat", "iceboat"):
        for course, boom in ((40, 5), (60, 25), (90, 30), (120, 40)):
            f = sail_figures(u.Boat(craft, 5.0, float(course), float(boom)))
            if f.hull_deg is not None:
                assert f.sail_deg + f.hull_deg == pytest.approx(f.apparent_deg, abs=1e-9)
                assert f.ratio == pytest.approx(steady_ratio(course, f.apparent_deg), rel=1e-9)
    keel = sail_figures(replace(PAGE, course_deg=42.0, boom_deg=0.0))
    assert [f"{x:.0f}" for x in (keel.sail_deg, keel.hull_deg, keel.apparent_deg)] == ["11", "16", "27"]
    ice = sail_figures(u.Boat("iceboat", 5.0, 52.0, 0.0))
    assert [f"{x:.1f}" for x in (ice.sail_deg, ice.hull_deg, ice.apparent_deg)] == ["11.3", "0.4", "11.7"]


def test_a_craft_with_a_steady_angle_goes_best_at_45_degrees_and_half_of_it():
    for beta in (7.5, 12.0, 27.0, 40.0):
        tried = [c / 100 for c in range(1, 9000)]
        best = max(tried, key=lambda c: u.to_windward(c, steady_ratio(c, beta)))
        assert best == pytest.approx(steady_course(beta), abs=0.011)
    # Bethwaite's fast ice yacht: 7.5 degrees at 135 degrees off the wind, "six times the true wind speed".
    assert f"{steady_ratio(135, 7.5):.1f}" == "6.1"
    assert f"{steady_course(12):.0f}" == "51"


def test_it_keeps_to_the_orcs_j24_within_a_quarter():
    for knots, (windward, across) in J24.items():
        best = u.courses("keelboat", knots * KNOT).best
        made = u.to_windward(best.course_deg, best.speed_m_s) / KNOT
        beam = u.best_boom("keelboat", knots * KNOT, 90.0).speed_m_s / KNOT
        assert 1 < made / windward < 1.15 and 1 < beam / across < 1.25
        assert abs(best.course_deg - 41) <= 4
    assert f"{u.courses('keelboat', 10 * KNOT).best.course_deg:.0f}" == "42"
    made = u.courses("keelboat", 10 * KNOT).best
    assert f"{4.03 * KNOT:.2f}" == "2.07" and f"{u.to_windward(made.course_deg, made.speed_m_s):.2f}" == "2.20"
    beam = u.best_boom("keelboat", 10 * KNOT, 90.0)
    assert f"{6.12 * KNOT:.2f}" == "3.15" and f"{beam.speed_m_s:.2f}" == "3.63" and beam.boom_deg == 27


def test_the_best_sail_short_of_across_the_wind_is_at_most_a_step_of_the_slider_beyond_the_stall():
    for craft in ("keelboat", "iceboat"):
        for wind in (2.0, 5.0, 8.0):
            for trim in u.courses(craft, wind).trims:
                if trim.speed_m_s > 0 and trim.course_deg < 90:
                    f = sail_figures(u.Boat(craft, wind, trim.course_deg, trim.boom_deg))
                    assert 0 < f.attack_deg < u.STALL_DEG + 1


def test_the_sails_numbers_are_the_orcs_and_join_viternas_without_a_step():
    assert u.polar("keelboat", 0.0) == (0.0, 0.0431) == u.polar("keelboat", -20.0)
    for angle, viscous, lift in u.ATTACHED[1:]:
        cl, cd = u.polar("keelboat", angle)
        assert cl == pytest.approx(lift) and cd == pytest.approx(viscous + u.lift_price("keelboat") * lift**2)
    before, after = u.polar("iceboat", 28.0), u.polar("iceboat", 28.0 + 1e-9)
    assert before == pytest.approx(after, abs=1e-7)
    cl, cd = u.polar("keelboat", 90.0)
    assert cl == pytest.approx(0, abs=1e-12) and cd == pytest.approx(1.34483)
    # Lift to drag: nearly nine at 5 degrees, six at the stall, one and two thirds at 45.
    assert [f"{lift / d:.1f}" for lift, d in (u.polar("keelboat", a) for a in (5.0, 28.0, 45.0))] == [
        "8.9",
        "6.3",
        "1.7",
    ]


def test_the_hulls_numbers():
    assert f"{u.hull_speed_m_s():.1f}" == "3.1" and f"{u.hull_speed_m_s() / KNOT:.1f}" == "6.0"
    # The friction coefficient: ITTC's line at the hull's speed over seven tenths of the waterline.
    reynolds = u.hull_speed_m_s() * 0.7 * u.WATERLINE_M / 1.19e-6
    assert 0.075 / (math.log10(reynolds) - 2) ** 2 == pytest.approx(u.FRICTION, rel=0.03)
    # At the hull's speed the waves cost as much as the friction, so 2.3 times the friction in all.
    v = u.hull_speed_m_s()
    friction = 0.5 * u.WATER_KG_M3 * v * v * u.WETTED_M2 * u.FRICTION
    assert u.resistance("keelboat", v, 0.0) == pytest.approx(2.3 * friction)
    assert f"{u.ICE_SAIL_M2:.1f}" == "6.2" and f"{u.ICE_KG:.0f}" == "148"


def test_it_refuses_what_is_no_craft_wind_course_or_sail():
    for change, words in (
        ({"craft": "raft"}, "keelboat or an iceboat"),
        ({"wind_m_s": 0.5}, "the wind is 1 to 12"),
        ({"wind_m_s": math.nan}, "the wind is 1 to 12"),
        ({"course_deg": 181.0}, "the course is 0 to 180"),
        ({"boom_deg": -1.0}, "the sail is 0 to 90"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("sail")}
    assert list(found) == ["fourteen", "theorem", "windward", "across", "ice", "rule"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [f"{found[k].measured:.2f}" for k in ("fourteen", "windward", "across", "ice")] == [
        "14.14",
        "4.28",
        "7.06",
        "3.78",
    ]
    assert f"{found['theorem'].measured:.2f}" == "36.61"
    f = sail_figures(PAGE)
    assert [f"{x:.2f}" for x in (f.sail_deg, f.hull_deg)] == ["9.95", "26.67"]
    assert [k for k, r in found.items() if r.derived] == ["theorem", "rule"]
    assert f"{found['rule'].expected:.1f}" == "50.9" and found["rule"].measured == 52
