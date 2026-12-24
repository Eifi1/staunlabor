"""The house on cushions' engine against the physics its page states.

Every figure in the page's sentences is asserted here: 0.71 g at the stiff house's roof and 0.11 on bearings for 16 cm of
room; what damping saves; the two beats; the lakebed's 0.43 of 0.56 g and 64 cm; the first twenty quakes drawn; Sendai's
twin houses as the source has them. Besides: the exact step against the closed answer to a steady push, the ground's
course, the spectrum against the houses, the refusals, the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import quake_isolation as engine
from staunlabor.domain.experiments.quake_isolation import QuakeFigures, Setup, course, figures, spectrum

pytestmark = pytest.mark.unit

PAGE = Setup()
LAKEBED = replace(PAGE, ground_s=2.5)
#: J. M. Kelly's course notes, 1992 (https://www.osti.gov/servlets/purl/769476), on the two test buildings in Sendai: "The
#: largest acceleration recorded on the ground surface was 87.27 gals (0.091g) and the corresponding peak accelerations
#: at the roofs were 272 gals (0.28g) for the conventional 42 gals (0.04g) for the isolated structure."
SENDAI_GALS = (87.27, 272.0, 42.0)
#: Te Papa: "Around Te Papa's base is a 400-millimetre seismic gap to allow for this movement."
TE_PAPA_CM = 40


def of(setup: Setup) -> QuakeFigures:
    return figures(setup, course(setup))


def test_the_bearings_leave_a_sixth_of_the_jolt_for_16_cm_of_room():
    f = of(PAGE)
    assert f"{max(map(abs, course(PAGE).ground_g)):.2f}" == "0.30"
    assert f"{f.fixed_g:.2f}" == "0.71" and f"{f.isolated_g:.2f}" == "0.11"
    assert f"{100 * f.ratio:.0f}" == "16" and round(1 / f.ratio) == 6
    assert f"{f.room_cm:.0f}" == "16" and f.room_cm < TE_PAPA_CM
    assert f"{f.fixed_cm:.1f}" == "4.4" and f"{f.isolated_cm:.1f}" == "0.7"
    assert f"{f.slow_s:.2f}" == "2.54" and f"{f.fast_s:.2f}" == "0.27"


def test_damping_saves_room():
    rooms = [of(replace(PAGE, bearing_damping=z)).room_cm for z in (0.02, 0.15, 0.3)]
    assert [f"{r:.0f}" for r in rooms] == ["38", "16", "10"]


def test_on_a_lakebed_that_swings_as_the_bearings_do_little_is_left_of_the_trick():
    f = of(LAKEBED)
    assert f"{f.fixed_g:.2f}" == "0.56" and f"{f.isolated_g:.2f}" == "0.43"
    assert f"{100 * f.ratio:.0f}" == "78" and f"{f.room_cm:.0f}" == "64"
    # With next to no damping the bearings make it worse.
    bare = of(replace(LAKEBED, bearing_damping=0.02))
    assert f"{100 * bare.ratio:.0f}" == "166" and f"{bare.room_cm:.0f}" == "142"


def test_the_first_twenty_quakes_say_the_same():
    hard = [of(replace(PAGE, seed=seed)).ratio for seed in range(1, 21)]
    lake = [of(replace(LAKEBED, seed=seed)).ratio for seed in range(1, 21)]
    assert (f"{100 * min(hard):.0f}", f"{100 * max(hard):.0f}") == ("10", "32")
    assert (f"{100 * min(lake):.0f}", f"{100 * max(lake):.0f}") == ("45", "112")
    assert sum(r > 1 for r in lake) == 3


def test_the_twin_houses_of_sendai_as_the_source_has_them():
    ground, fixed, isolated = (gal / 100 / engine.G0 for gal in SENDAI_GALS)
    assert (f"{ground:.2f}", f"{fixed:.2f}", f"{isolated:.2f}") == ("0.09", "0.28", "0.04")


def test_a_steady_push_ends_in_the_closed_answer():
    # A constant acceleration a from rest: x = -(a/ω²)(1 - e^(-ζωt)(cos ω_d t + ζω/ω_d sin ω_d t)).
    omega, damping = 2 * math.pi / 0.5, 0.05
    fast = omega * math.sqrt(1 - damping**2)
    states = engine._states(engine._oscillator(0.5, damping), [2.0] * 301)
    for i in (1, 7, 100, 300):
        t = i * engine.STEP_S
        fade = math.exp(-damping * omega * t)
        swing = math.cos(fast * t) + damping * omega / fast * math.sin(fast * t)
        assert states[i][0] == pytest.approx(-2 / omega**2 * (1 - fade * swing), rel=1e-10)


def test_a_steady_push_shifts_the_slab_as_far_as_the_bearings_give():
    # At rest again: the slab's spring holds the whole mass, the house's spring its own.
    rest = engine._states(engine._isolated(replace(PAGE, bearing_damping=0.3)), [1.0] * 6001)[-1]
    assert rest[2] == pytest.approx(-((2.5 / (2 * math.pi)) ** 2), rel=1e-6)
    assert rest[0] == pytest.approx(-((0.5 / (2 * math.pi)) ** 2), rel=1e-6)


def test_a_house_as_stiff_as_can_be_goes_with_its_slab():
    # On bearings the house of 0.2 s moves nearly as the simple oscillator of the bearings does.
    run = course(replace(PAGE, house_s=0.2))
    alone = engine._states(engine._oscillator(2.5, 0.15), [engine.G0 * a for a in run.ground_g])
    assert max(map(abs, run.slab_cm)) == pytest.approx(100 * max(abs(x) for x, _ in alone), rel=0.03)


def test_the_quake_swells_lasts_and_dies_away():
    ground = engine.ground(PAGE)
    assert len(ground) == 4001 and ground[0] == 0
    assert max(map(abs, ground)) == pytest.approx(0.3 * engine.G0, rel=1e-12)
    loud = max(map(abs, ground[400:1401]))
    assert max(map(abs, ground[:100])) < 0.1 * loud and max(map(abs, ground[3000:])) < 0.1 * loud
    assert engine.WAVES == 120 and engine.FULL_FROM_S == 4 and engine.FULL_TO_S - engine.FULL_FROM_S == 10
    # Twice as strong, twice as much of everything; another number, another quake.
    double = of(replace(PAGE, strength_g=0.6))
    assert double.room_cm == pytest.approx(2 * of(PAGE).room_cm, rel=1e-12)
    assert engine.ground(replace(PAGE, seed=9)) != ground


def test_the_ground_is_strongest_around_its_own_beat():
    assert f"{2 * math.pi / 15.6:.1f}" == "0.4"
    for beat in (0.4, 2.5):
        own = 2 * math.pi / beat
        assert engine.density(own, beat) > max(engine.density(own / 5, beat), engine.density(3 * own, beat))
        # The cut takes the slowest waves away almost entirely.
        assert engine.density(own / 50, beat) < 0.05


def test_the_spectrum_goes_through_the_house_on_its_foundation():
    run = course(PAGE)
    points = spectrum(run.ground_g, engine.HOUSE_DAMPING)
    assert len(points) == engine.PERIODS == 81
    near = min(points, key=lambda p: abs(p.period_s - 0.5))
    assert near.period_s == pytest.approx(0.5, rel=0.01)
    assert near.way_cm == pytest.approx(of(PAGE).fixed_cm, rel=0.03)
    assert near.accel_g == pytest.approx(of(PAGE).fixed_g, rel=0.03)
    # The very stiffest go with the ground, and slow ones feel little on hard ground.
    assert points[-1].accel_g < 0.3 * points[0].accel_g
    # On the lakebed the hump lies near the ground's beat.
    lake = max(spectrum(course(LAKEBED).ground_g, engine.HOUSE_DAMPING), key=lambda p: p.accel_g)
    assert 2 < lake.period_s < 3


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"seed": 0}, "1 to 9999"),
        ({"seed": 1.5}, "1 to 9999"),
        ({"strength_g": 0.61}, "0.05 to 0.6 g"),
        ({"strength_g": math.nan}, "0.05 to 0.6 g"),
        ({"ground_s": 0.1}, "0.2 to 3 s"),
        ({"house_s": 1.6}, "0.2 to 1.5 s"),
        ({"bearing_s": 1.4}, "1.5 to 4 s"),
        ({"bearing_damping": 0.31}, "0.02 to 0.3"),
    ],
)
def test_the_engine_refuses_what_it_does_not_model(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        Setup(**change)  # type: ignore[arg-type]


def test_the_five_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("baseisolation")}
    assert list(found) == ["slow", "fast", "hard", "lean", "price"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True]
    assert f"{found['slow'].expected:.2f}" == "2.54" and f"{found['hard'].expected:.3f}" == "1.616"
    assert found["fast"].expected == 75 and f"{found['fast'].measured:.0f}" == "84"
    assert f"{found['lean'].expected:.2f}" == "4.39" and f"{found['price'].expected:.3f}" == "0.103"
    # The price's step: 0.160 m, 1.01 m/s².
    room = of(PAGE).room_cm / 100
    assert f"{room:.3f}" == "0.160" and f"{(2 * math.pi / 2.5) ** 2 * room:.2f}" == "1.01"
