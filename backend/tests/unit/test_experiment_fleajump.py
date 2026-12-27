"""The engine of the flea that draws a spring against the physics its page states.

Every figure in the page's sentences is asserted here: 1.3 m/s after 0.91 mm in 1.4 ms, 95 times gravity; some 4000 W for each
kilogram of muscle, eight times the 500 it gives, and 56 when the spring is loaded in 100 ms, seventy times as long; 0.59 m/s with muscles
alone, 0.79 even at 1200 W/kg, 45 % of the speed, 5 % of whose work the weight would take; no spring needed from 9.8 mm on; 14.0 cm and 3.3 cm, 78 lengths and
18, 3.1 cm and 0.7 cm high; 136 lengths for the fastest flea measured, 190 without air; the air's 17 % of the range and 10 % of
the height; the energies of 1967. Then the flight, the bounds, the refusals and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import flea_jump as engine
from staunlabor.domain.experiments import fleajump_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/fleajump/de-CH.json"
#: The fastest take-off among the hedgehog fleas of Sutton and Burrows (2011), "between 0.9 and 1.85 m s–1".
FASTEST_M_S = 1.85
#: Bennet-Clark and Lucey (1967), erg: a jump of the rabbit flea, a muscle's work and a resilin pad's store, "on each side".
JUMP_ERG, MUSCLE_ERG, PAD_ERG = 2.25, 1.96, 4.0
#: The most power of vertebrate muscle that the paper on the globular springtail (2024) compares with, W/kg.
VERTEBRATE_W_KG = 1200.0
#: Readings the page quotes and does not compute: Sutton and Burrows (2011); Sutton and others (2016), "between 100 and 500 W kg−1".
QUOTED = {
    "play.speed_hint": ("0.9 bis 1.85 m/s",),
    "play.muscle_hint": ("100 bis 500 W/kg",),
    "computed.sources": ("aus einer Studie von 2011",),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["fleajump"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


@pytest.mark.parametrize("key", QUOTED)
def test_the_page_quotes_its_sources_figures(key: str):
    assert all(part in said(key) for part in QUOTED[key])


def _drag(mass_mg: float) -> float:
    return engine.DRAG_PER_M * (engine.DRAG_MG / mass_mg) ** (1 / 3)


def test_the_page_starts_with_the_measured_flea():
    assert (PAGE.speed_m_s, PAGE.push_mm, PAGE.angle_deg, PAGE.mass_mg) == (1.3, 0.91, 39.0, 0.7)
    assert (PAGE.load_ms, PAGE.muscle_w_kg, PAGE.share, PAGE.air) == (100.0, 500.0, 0.15, True)
    assert PAGE.push_mm == pytest.approx(1.3 * 1.4 / 2)
    assert (engine.FLEA_MG, engine.FLEA_MM) == (0.7, 1.8)


def test_the_push_is_over_in_a_millisecond_and_asks_for_eight_times_the_muscles_power():
    f = fleajump_figures(PAGE)
    assert f"{f.push_ms:.1f}" == "1.4"
    assert round(f.direct_w_kg, -3) == 4000 and round(f.direct_w_kg / PAGE.muscle_w_kg) == 8
    assert f"{f.load_w_kg:.0f}" == "56" and f.loads
    assert round(PAGE.load_ms / f.push_ms, -1) == 70
    assert round(PAGE.speed_m_s / (f.push_ms / 1000) / engine.G) == 95
    assert f.direct_w_kg / f.load_w_kg == pytest.approx(PAGE.load_ms / f.push_ms)


def test_muscles_alone_reach_less_than_half_the_speed():
    f = fleajump_figures(PAGE)
    assert f"{f.muscle_m_s:.2f}" == "0.59" and f"{f.muscle_ms:.1f}" == "2.3"
    assert f"{f.muscle_m_s / PAGE.speed_m_s:.0%}" == "45%"
    work = f.muscle_m_s**2 / 2
    assert work == pytest.approx(PAGE.share * PAGE.muscle_w_kg * f.muscle_ms / 1000)
    assert f"{engine.G * PAGE.push_mm / 1000 / work:.0%}" == "5%"
    strong = (3 * PAGE.share * VERTEBRATE_W_KG * PAGE.push_mm / 1000) ** (1 / 3)
    assert f"{strong:.2f}" == "0.79"
    assert engine.muscle_speed(PAGE, 8 * 0.91) == pytest.approx(2 * f.muscle_m_s)


def test_from_ten_millimetres_on_no_spring_is_needed():
    f = fleajump_figures(PAGE)
    assert f"{f.enough_mm:.1f}" == "9.8"
    assert engine.muscle_speed(PAGE, f.enough_mm) == pytest.approx(PAGE.speed_m_s)
    long = replace(PAGE, push_mm=10.0)
    assert fleajump_figures(long).muscle_m_s > long.speed_m_s


def test_the_spring_carries_the_flea_four_times_as_far():
    f = fleajump_figures(PAGE)
    assert (f"{100 * f.spring.range_m:.1f}", f"{100 * f.muscle.range_m:.1f}") == ("14.0", "3.3")
    assert (f"{100 * f.spring.height_m:.1f}", f"{100 * f.muscle.height_m:.1f}") == ("3.1", "0.7")
    assert round(f.spring.range_m / f.muscle.range_m) == 4
    assert f"{f.lengths:.0f}" == "78" and f"{f.muscle.range_m / 1.8e-3:.0f}" == "18"


def test_two_hundred_lengths_are_not_reached():
    fast = replace(PAGE, speed_m_s=FASTEST_M_S)
    assert f"{fleajump_figures(fast).lengths:.0f}" == "136"
    assert f"{fleajump_figures(replace(fast, air=False)).lengths:.0f}" == "190"
    assert f"{100 * fleajump_figures(fast).spring.range_m:.0f}" == "24"


def test_the_air_takes_a_sixth_of_the_range_and_a_tenth_of_the_height():
    f, free = fleajump_figures(PAGE), fleajump_figures(replace(PAGE, air=False))
    assert f"{1 - f.spring.range_m / free.spring.range_m:.0%}" == "17%"
    assert f"{f.height_left:.0%}" == "90%" and free.height_left == pytest.approx(1)


def test_the_jump_is_no_question_of_energy():
    assert f"{JUMP_ERG / 10:.3f}" == "0.225" and f"{2 * MUSCLE_ERG / 10:.2f}" == "0.39"
    assert 2 * PAD_ERG / 10 == 0.8 and JUMP_ERG < 2 * MUSCLE_ERG < 2 * PAD_ERG
    assert f"{PAGE.mass_mg * 1e-6 * PAGE.speed_m_s**2 / 2 * 1e6:.2f}" == "0.59"


def test_the_drag_is_that_of_the_flea_that_rises_four_tenths_of_a_metre():
    twice = 2 * _drag(0.4)
    assert math.log(1 + twice) / twice == pytest.approx(0.4, abs=1e-5)
    # With a drag coefficient of 1 in air of 1.2 kg/m³ that is a flea of 1.35 mm² seen from the front.
    assert f"{twice * 0.4 / 1.2:.2f}" == "1.35"


def test_the_flight_is_a_parabola_without_air():
    free = replace(PAGE, air=False)
    flight = fleajump_figures(free).spring
    angle = math.radians(39)
    assert flight.range_m == pytest.approx(1.69 * math.sin(2 * angle) / engine.G, rel=1e-9)
    assert flight.height_m == pytest.approx((1.3 * math.sin(angle)) ** 2 / (2 * engine.G), rel=1e-9)
    assert flight.time_s == pytest.approx(2 * 1.3 * math.sin(angle) / engine.G, rel=1e-9)


@pytest.mark.parametrize("speed", engine.SPEED_M_S)
@pytest.mark.parametrize("mass", engine.MASS_MG)
def test_straight_up_the_flight_meets_the_closed_formula(speed, mass):
    f = fleajump_figures(replace(PAGE, speed_m_s=speed, mass_mg=mass, angle_deg=90.0))
    k = _drag(mass)
    assert f.spring.height_m == pytest.approx(math.log(1 + k * speed**2 / engine.G) / (2 * k), rel=1e-6)
    assert abs(f.spring.range_m) < 1e-12


def test_every_flight_starts_and_ends_on_the_ground():
    for angle in engine.ANGLE_DEG:
        for speed in engine.SPEED_M_S:
            for air in (True, False):
                f = fleajump_figures(replace(PAGE, angle_deg=angle, speed_m_s=speed, air=air))
                for flight in (f.spring, f.muscle):
                    assert flight.path[0] == (0.0, 0.0, 0.0) and flight.path[-1][2] == 0.0
                    assert all(y > 0 for _, _, y in flight.path[1:-1])
                    assert all(b[0] > a[0] for a, b in zip(flight.path, flight.path[1:], strict=False))
                    assert max(y for _, _, y in flight.path) <= flight.height_m + 1e-12


def test_too_short_a_time_does_not_load_the_spring():
    assert not fleajump_figures(replace(PAGE, load_ms=10.0)).loads
    assert f"{fleajump_figures(replace(PAGE, load_ms=10.0)).load_w_kg:.0f}" == "563"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"speed_m_s": 2.1}, "0.5 to 2 m/s"),
        ({"push_mm": 0.0}, "0.3 to 10 mm"),
        ({"load_ms": 5.0}, "10 to 500 ms"),
        ({"muscle_w_kg": math.nan}, "60 to 500 W/kg"),
        ({"share": 0.5}, "a tenth to three tenths"),
        ({"angle_deg": 91.0}, "20 to 90 degrees"),
        ({"mass_mg": 2.0}, "0.2 to 1.5 mg"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("fleajump")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"push_time": "0.740", "range": "168.566", "air_left": "0.812", "straight_up": "0.076", "mantis": "0.653"}
    assert {key: f"{checked[key].measured:.3f}" for key in said} == said
    assert f"{checked['power'].expected:.0f}" == "4024" and pytest.approx(0.845) == 1.3**2 / 2
    # The mantis' push is the model's own, so the measured speed and time alone would give the speed back whatever it was.
    assert f"{2 / 3 * 0.66 * 20.7:.1f}" == "9.1" and pytest.approx(10.2) == 0.15 * 68
    assert f"{1.55**2 / (2 * engine.G):.3f}" == "0.122"
    assert 2 * 0.5 / 1.0 == 1.0  # mm in ms: the source's longer push is one to 1 m/s
