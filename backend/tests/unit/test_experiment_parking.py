"""How small the gap may be, checked: every figure the page's words state (``locales/exhibits/parking``), the least gap found
again by driving, and the engine's refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import parallel_parking as engine

pytestmark = pytest.mark.unit

PAGE = engine.Parking()
#: The page's small car; the parked cars stay as wide as the compact one.
SMALL = replace(PAGE, circle_m=6.95, wheelbase_m=1.873, front_m=0.424, rear_m=0.398, width_m=1.663)


def fitted(p: engine.Parking) -> engine.Parking:
    """The same car and gap on the line the page's button sets."""
    f = engine.figures(p)
    lo, hi = engine.AHEAD_M
    return replace(p, angle_deg=f.fit_deg, ahead_m=min(hi, max(lo, f.fit_ahead_m)))


def test_the_compact_car_needs_its_length_and_1_66_m():
    f = engine.figures(PAGE)
    assert round(f.long_m, 2) == 4.28
    assert round(f.extra_m, 2) == 1.66 < f.extra_m
    # Rounded up, or the gap of the words would be too short.
    assert math.ceil(100 * f.least_m) == 595


def test_the_small_car_needs_3_95_m():
    f = engine.figures(SMALL)
    assert round(f.extra_m, 2) == 1.25
    assert math.ceil(100 * f.least_m) == 395


def test_the_circles_of_wheel_and_corner():
    f = engine.figures(PAGE)
    assert round(f.wheel_m, 2) == 4.89
    assert round(f.corner_m, 2) == 6.00
    assert round(f.middle_m, 2) == 4.00


def test_a_metre_less_of_turning_circle_saves_20_cm():
    tighter = engine.figures(replace(PAGE, circle_m=10.1))
    assert round(tighter.extra_m, 2) == 1.46


def test_a_parked_car_two_metres_wide_asks_for_12_cm_more():
    wide = engine.figures(replace(PAGE, parked_m=2.0))
    assert round(100 * (wide.extra_m - engine.figures(PAGE).extra_m)) == 12


def test_the_rear_overhang_only_counts_as_length():
    longer = engine.figures(replace(PAGE, rear_m=1.312))
    assert longer.extra_m == pytest.approx(engine.figures(PAGE).extra_m, abs=1e-12)


def test_the_car_s_own_width_does_not_change_the_least_gap():
    slim = engine.figures(replace(PAGE, width_m=1.5))
    assert slim.least_m == pytest.approx(engine.figures(PAGE).least_m, abs=1e-12)


def test_the_line_that_fits_turns_by_44_degrees_and_starts_35_cm_behind_the_front_cars_rear():
    tight = engine.figures(replace(PAGE, gap_m=5.95))
    assert round(tight.fit_deg, 1) == 44.5
    assert round(tight.fit_ahead_m, 2) == -0.35
    assert engine.drive(fitted(replace(PAGE, gap_m=5.95))).ends == "through"
    assert engine.drive(fitted(replace(PAGE, gap_m=5.94))).ends == "front"


def test_nose_first_the_front_wheel_would_go_66_cm_beyond_the_line():
    f = engine.figures(PAGE)
    assert round(f.nose_m, 2) == 0.66
    # The wheel passes its lowest point on the way: it stands 28 degrees round, and the car turns by 44.
    assert round(math.degrees(math.atan2(PAGE.wheelbase_m, f.wheel_m))) == 28 < f.fit_deg


def test_the_front_swings_out_by_1_11_m_and_the_rear_corner_by_7_cm():
    f = engine.figures(fitted(PAGE))
    assert round(f.swing_m, 2) == 1.11
    assert round(100 * (math.hypot(f.wheel_m, PAGE.rear_m) - f.wheel_m)) == 7
    # The same swing read off the car's corners on the way.
    most = max(engine.outline(fitted(PAGE), engine.pose(fitted(PAGE), k / 2000))[2][1] for k in range(1001))
    assert most - (PAGE.parked_m + engine.BESIDE_M + PAGE.width_m) == pytest.approx(f.swing_m, abs=1e-4)
    # Turned by less than the corner's own angle it never gets that far.
    little = replace(PAGE, angle_deg=20)
    top = engine.outline(little, engine.pose(little, 0.5))[2][1]
    beside = PAGE.parked_m + engine.BESIDE_M + PAGE.width_m
    assert top - beside == pytest.approx(engine.figures(little).swing_m, abs=1e-9)


def test_driving_finds_the_least_gap_again_for_every_car():
    """A gap as long as the formula says is passed without a touch, one 5 cm shorter is not."""
    for circle in (6.95, 9.5, 11.1, 13.0):
        for base in (1.873, 2.62, 3.2):
            for parked in (1.5, 1.789, 2.2):
                if circle < engine.least_circle_m(base, PAGE.width_m):
                    continue
                car = replace(PAGE, circle_m=circle, wheelbase_m=base, parked_m=parked)
                least = engine.figures(car).least_m
                assert engine.drive(fitted(replace(car, gap_m=least))).ends == "through", car
                assert engine.drive(fitted(replace(car, gap_m=least - 0.05))).ends == "front", car


def test_in_a_longer_gap_the_line_shares_the_play_and_ends_at_the_kerb():
    done = engine.drive(fitted(replace(PAGE, gap_m=7.0)))
    assert done.ends == "through"
    assert done.kerb_m == pytest.approx(engine.KERB_M, abs=1e-9)
    assert done.behind_m == pytest.approx((7.0 - engine.figures(PAGE).least_m) / 2, abs=1e-9)


def test_the_first_try_of_the_page_touches_the_car_in_front():
    start = engine.drive(PAGE)
    assert start.ends == "front"
    assert 0.5 < start.share < 1


@pytest.mark.parametrize(
    ("change", "ends"),
    [
        ({"angle_deg": 54.0, "ahead_m": -0.5}, "kerb"),
        ({"angle_deg": 45.0, "ahead_m": -1.0}, "behind"),
        ({"angle_deg": 36.0, "ahead_m": -1.0}, "through"),
    ],
)
def test_a_line_that_does_not_fit_ends_elsewhere(change: dict[str, float], ends: str):
    assert engine.drive(replace(PAGE, **change)).ends == ends


def test_turned_too_little_the_car_stops_far_from_the_kerb():
    assert engine.drive(replace(PAGE, angle_deg=36.0, ahead_m=-1.0)).kerb_m > 0.9


def test_the_two_arcs_join_and_the_rear_axle_never_slips_sideways():
    p = fitted(PAGE)
    h = 1e-6
    for share in (0.1, 0.3, 0.499, 0.501, 0.8):
        (x0, y0, _), (x1, y1, _) = engine.pose(p, share - h), engine.pose(p, share + h)
        turn = engine.pose(p, share)[2]
        across = -(x1 - x0) * math.sin(turn) + (y1 - y0) * math.cos(turn)
        assert abs(across) < 1e-9
    assert engine.pose(p, 1.0)[2] == 0


@pytest.mark.parametrize(
    "change",
    [
        {"gap_m": 2.9},
        {"angle_deg": 81.0},
        {"ahead_m": math.nan},
        {"circle_m": 14.0},
        {"wheelbase_m": 1.0},
        {"front_m": 0.1},
        {"rear_m": 2.0},
        {"width_m": 3.0},
        {"parked_m": 0.0},
        {"circle_m": 7.0},
    ],
)
def test_refuses_what_is_no_such_car(change: dict[str, float]):
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_refuses_a_share_beyond_the_way():
    with pytest.raises(ValueError):
        engine.pose(PAGE, 1.1)


def test_ten_centimetres_of_front_overhang_shift_the_extra_by_3_cm():
    extra = engine.figures(PAGE).extra_m
    for front in (PAGE.front_m - 0.1, PAGE.front_m + 0.1):
        assert round(100 * abs(engine.figures(replace(PAGE, front_m=front)).extra_m - extra)) == 3


def test_the_figures_in_the_checks_steps():
    f = engine.figures(PAGE)
    assert (round(f.wheel_m, 3), round(f.corner_m, 3), round(f.middle_m, 3)) == (4.893, 5.998, 3.998)
    assert round(f.extra_m + PAGE.wheelbase_m + PAGE.front_m, 3) == 5.133
    assert round(f.extra_m, 3) == 1.663
    # In the gap of 6.50 m the source's typical car bumps on the page's first way in.
    typical = replace(PAGE, circle_m=10.8, wheelbase_m=2.6, front_m=1.3, parked_m=1.7)
    assert engine.drive(typical).ends == "front"


def test_the_checks_hold():
    checks = {r.key: r for r in results("parking")}
    assert list(checks) == ["typical", "compact", "wall", "turn", "rolled"]
    for r in checks.values():
        assert abs(r.measured / r.expected - 1) <= r.tolerance, r.key
    assert round(checks["wall"].measured, 2) == 7.44
    assert round(checks["rolled"].measured, 2) == 0.64
