"""When the front wheel rises (``motorbike_wheelie.py``): every figure the page's prose states, the loads against the
sums they must keep, the limits, the tyres' grip against a load worked out by trial, the turn against its energy, and
the refusals.

What was measured on real motorcycles (Fatzinger and others' pitch-over tests) stands here as its source prints it; the
model does not produce it.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import wheelie as checks
from staunlabor.domain.experiments import motorbike_wheelie as engine
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

G = 9.80665
PAGE = engine.Machine()
#: The page's other two: an upright bicycle after Wikipedia (its wheelbase and mass assumed), a long low machine (assumed).
BICYCLE = engine.Machine(wheelbase_m=1.0, centre_m=0.4, height_m=1.2, mass_kg=90.0, grip=0.8)
LONG = engine.Machine(wheelbase_m=1.7, centre_m=0.7, height_m=0.5, mass_kg=320.0, grip=0.9)
#: E. Fatzinger and others, SAE 2019-01-0426, abstract: three sport bikes braked until they pitched over, in g.
PITCHED_OVER_G = (0.8, 0.86)
BIKES = [
    engine.Machine(wheelbase, share * wheelbase, height, 240.0, grip)
    for wheelbase, share, height, grip in itertools.product(
        (1.0, 1.4, 2.0), (0.3, 0.5, 0.7), (0.4, 0.7, 1.3), (0.2, 0.8, 1.4)
    )
]


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_page_s_bike_is_the_published_model_s_mass_on_a_sports_bike_s_wheelbase() -> None:
    assert (PAGE.wheelbase_m, PAGE.centre_m, PAGE.height_m, PAGE.mass_kg, PAGE.grip) == (1.4, 0.7, 0.7, 240.0, 1.2)
    assert pytest.approx(math.sqrt(60 / 240), rel=1e-15) == engine.GYRATION_M
    # Wikipedia, "Honda CBR1000RR": 55.2 to 55.6 inches.
    assert round(55.2 * 0.0254, 1) == round(55.6 * 0.0254, 1) == PAGE.wheelbase_m


def test_standing_each_wheel_carries_half_and_at_5_the_front_a_quarter() -> None:
    standing, half = engine.figures(PAGE, 0.0), engine.figures(PAGE, engine.START_MS2)
    assert round(standing.front_n) == round(standing.rear_n) == 1177
    assert engine.START_MS2 == 5.0
    assert (round(half.front_n), round(half.rear_n)) == (577, 1777)
    weight = PAGE.mass_kg * G
    assert f"{100 * half.front_n / weight:.1f}" == "24.5"
    assert standing.lifts == half.lifts == "none"


def test_the_front_wheel_lifts_at_one_g_whatever_the_mass_and_the_wheelbase() -> None:
    assert engine.liftoff_ms2(PAGE) == pytest.approx(G, rel=1e-15)
    assert f"{engine.liftoff_ms2(PAGE):.1f}" == "9.8"
    for other in (replace(PAGE, mass_kg=400.0), replace(PAGE, wheelbase_m=1.8)):
        assert engine.liftoff_ms2(other) == engine.liftoff_ms2(PAGE)
    assert engine.figures(PAGE, 9.8).lifts == "none"
    assert engine.figures(PAGE, 9.9).lifts == "front"
    assert engine.figures(PAGE, -9.9).lifts == "rear"


def test_a_centre_10_cm_back_or_higher_lifts_earlier() -> None:
    assert f"{engine.liftoff_ms2(replace(PAGE, centre_m=0.6)) / G:.2f}" == "0.86"
    assert f"{engine.liftoff_ms2(replace(PAGE, height_m=0.8)) / G:.2f}" == "0.87"
    # The same centre, moved back, lets the bike brake harder.
    assert f"{engine.tip_ms2(replace(PAGE, centre_m=0.6)) / G:.2f}" == "1.14"


def test_the_upright_bicycle_pitches_over_at_half_a_g_and_real_sport_bikes_before_one() -> None:
    assert engine.tip_ms2(BICYCLE) / G == pytest.approx(0.5, rel=1e-12)
    assert engine.tip_ms2(PAGE) / G == pytest.approx(1.0, rel=1e-12)
    assert PITCHED_OVER_G[1] < engine.tip_ms2(PAGE) / G
    # Forward it would lift at a third of a g, a push no page sentence promises a cyclist.
    assert f"{engine.liftoff_ms2(BICYCLE) / G:.2f}" == "0.33"


def test_the_long_low_machine_spins_its_wheel_and_slides_before_either_wheel_lifts() -> None:
    f = engine.figures(LONG, 15.0)
    assert f.slips and f.lifts == "none" and f.real_ms2 < f.liftoff_ms2
    assert f"{f.liftoff_ms2 / G:.1f}" == "1.4"
    braked = engine.figures(LONG, -15.0)
    assert braked.slips and braked.lifts == "none"


def test_the_wheel_needs_a_grip_of_b_over_h_to_lift_the_front() -> None:
    assert engine.figures(replace(PAGE, grip=0.99), 20.0).lifts == "none"
    assert engine.figures(replace(PAGE, grip=1.01), 20.0).lifts == "front"
    # At 0.8, as Wikipedia has rubber on dry asphalt at best, 6.5 m/s² is all there is.
    assert f"{engine.grip_drive_ms2(replace(PAGE, grip=0.8)):.1f}" == "6.5"


@pytest.mark.parametrize("bike", BIKES, ids=str)
def test_the_loads_keep_their_sums_and_no_tyre_pushes_more_than_its_grip(bike) -> None:
    weight = bike.mass_kg * G
    for push in (-15.0, -6.0, 0.0, 6.0, 15.0):
        f = engine.figures(bike, push)
        assert f.front_n >= -1e-9 * weight and f.rear_n >= -1e-9 * weight
        if f.lifts == "none":
            assert f.front_n + f.rear_n == pytest.approx(weight, rel=1e-12)
            # Moments about the centre of mass.
            turn = f.front_n * (bike.wheelbase_m - bike.centre_m) - f.rear_n * bike.centre_m
            assert turn == pytest.approx(-bike.mass_kg * f.real_ms2 * bike.height_m, abs=1e-9 * weight)
            on = f.rear_n if push > 0 else f.front_n
            assert bike.mass_kg * abs(f.real_ms2) <= bike.grip * on * (1 + 1e-9)
            if f.slips:
                assert bike.mass_kg * abs(f.real_ms2) == pytest.approx(bike.grip * on, rel=1e-9)
            # The slanted pull meets the road between the tyres, and weighs on them by its place.
            assert f.front_n == pytest.approx(weight * f.foot_m / bike.wheelbase_m, abs=1e-9 * weight)
            assert -1e-9 <= f.foot_m <= bike.wheelbase_m + 1e-9
        else:
            assert f.foot_m < 0 if f.lifts == "front" else f.foot_m > bike.wheelbase_m
            assert max(f.front_n, f.rear_n) > weight


def test_opened_to_11_the_bike_is_at_its_balance_point_45_degrees_up_after_a_second() -> None:
    held = engine.run(PAGE, 11.0)
    t, pitch, rate = held.samples[-1]
    assert held.ending == "balance"
    assert f"{t:.2f}" == "0.99"
    assert math.degrees(pitch) == pytest.approx(45.0, abs=1e-6)
    assert f"{math.degrees(rate):.0f}" == "161"
    # A hair over the limit it takes longer, not less far.
    assert f"{engine.run(PAGE, 9.9).samples[-1][0]:.1f}" == "1.7"


def test_the_turn_only_gets_faster_and_keeps_the_energy() -> None:
    r, phi = math.hypot(0.7, 0.7), math.pi / 4
    for push in (9.9, 11.0):
        samples = engine.run(PAGE, push).samples
        assert all(b[2] > a[2] for a, b in itertools.pairwise(samples))
        for _, pitch, rate in samples:
            work = push * r * (math.cos(phi) - math.cos(phi + pitch)) - G * r * (math.sin(phi + pitch) - math.sin(phi))
            assert (0.25 + r * r) * rate * rate / 2 == pytest.approx(work, abs=1e-9)


def test_the_higher_the_wheel_the_less_push_holds_it() -> None:
    needs = [engine.hold_ms2(PAGE, math.radians(d)) for d in range(46)]
    assert needs[0] == pytest.approx(engine.liftoff_ms2(PAGE), rel=1e-12)
    assert all(b < a for a, b in itertools.pairwise(needs))
    assert needs[-1] == pytest.approx(0.0, abs=1e-12)
    f = engine.figures(PAGE, 0.0)
    assert f"{f.hold_half_ms2:.1f}" == "4.1" and math.degrees(f.balance_rad) / 2 == pytest.approx(22.5)


def test_braking_mirrors_the_throttle_and_ends_as_the_bike_stands() -> None:
    assert engine.run(PAGE, -11.0) == engine.run(PAGE, 11.0)
    turned = replace(PAGE, centre_m=0.6)
    mirrored = replace(PAGE, centre_m=PAGE.wheelbase_m - 0.6)
    assert engine.tip_ms2(turned) == pytest.approx(engine.liftoff_ms2(mirrored), rel=1e-12)
    assert engine.figures(turned, 0.0).nose_balance_rad == pytest.approx(engine.figures(mirrored, 0.0).balance_rad)
    assert pytest.approx(90) == engine.BRAKE_FROM_MS * 3.6
    stopped = engine.run(PAGE, -9.0)
    assert stopped.ending == "stopped" and stopped.samples[-1][0] == pytest.approx(25 / 9)
    assert engine.run(PAGE, 5.0).ending == "time" and engine.run(PAGE, 5.0).samples[-1] == (engine.RUN_S, 0.0, 0.0)


def test_at_50_km_h_the_lift_takes_33_kilowatts() -> None:
    assert f"{engine.figures(PAGE, 0.0).power_w / 1000:.1f}" == "32.7"
    assert pytest.approx(50) == engine.POWER_MS * 3.6


def test_it_refuses_what_makes_no_bike() -> None:
    for change, words in (
        ({"wheelbase_m": 0.7}, "apart"),
        ({"centre_m": 1.4}, "between the wheels"),
        ({"height_m": 0.1}, "2 m up"),
        ({"mass_kg": math.nan}, "weigh"),
        ({"grip": 0.0}, "grip"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)
    with pytest.raises(ValueError, match="either way"):
        engine.figures(PAGE, 20.1)
    with pytest.raises(ValueError, match="upright"):
        engine.hold_ms2(PAGE, -0.1)


def test_the_words_state_these_figures() -> None:
    words = words_of("en")["experiments"]["wheelie"]
    assert "1177 N" in words["model"]["load_numbers"] and "577" in words["model"]["load_numbers"]
    assert "0.86 g" in words["model"]["limit_numbers"]
    assert f"{PITCHED_OVER_G[0]:.2f} to {PITCHED_OVER_G[1]:.2f} g" in words["model"]["measured"]
    assert "32.7 kW" in words["model"]["power_numbers"]
    assert "twice that at 100 km/h" in words["model"]["power_numbers"]
    twice = PAGE.mass_kg * engine.liftoff_ms2(PAGE) * 100 / 3.6
    assert twice == pytest.approx(2 * engine.figures(PAGE, 0.0).power_w)
    assert "6.5 m/s²" in words["model"]["grip_numbers"]
    assert "0.99 s" in words["computed"]["turn_numbers"] and "161" in words["computed"]["turn_numbers"]
