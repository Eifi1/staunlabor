"""The engine of weighing by swinging against the physics its page states.

Every figure in the page's sentences is asserted here: 75 kg in orbit, naught on the scale, 1.82 s a swing; 1020 N/m and 10.2 kg
from two weights, 998 N/m from the springs; up to 0.6 kg too much between the two; 10 kg loose at 2 Hz and at 4 Hz; the half-filled
container that read 10.9 instead of 8.6 kg; 82 and 14 cm of stretch; 3.2 kg for a tenth of a second, almost 10 with one swing; Skylab's
0.1 % and pounds. Then the motion against its two equations, the refusals and the checks.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import inertial_scale as engine
from staunlabor.domain.experiments import weighinorbit_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
LB = engine.POUND_KG
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/weighinorbit"
CODES = ["de-CH", "en", "es", "fr", "it", "hu", "zh"]
#: The report's container half full of water, lb: what it weighed, what it weighed empty, and what the chair read.
WET, DRY, READ = 19.0, 10.35, 24.1
#: What the first crew of Skylab lost, lb, and how good its chair was (Stern, "Mass Measurements Aboard Space Station Skylab").
LOST = (3, 6)
SKYLAB = 0.001


def test_in_orbit_the_scale_shows_nothing_and_the_chair_the_kilograms():
    f = weighinorbit_figures(PAGE)
    assert f.scale_kg == 0 and f.sag_cm == 0
    assert f.chair_kg == pytest.approx(75) and f.extra_kg == pytest.approx(0, abs=1e-9)
    assert f"{f.swing_s:.2f}" == "1.82" and f"{f.timed_s:.2f}" == "5.45"


def test_the_place_changes_the_scale_and_the_stretch_and_not_the_time():
    orbit, moon, earth = (weighinorbit_figures(replace(PAGE, where=where)) for where in ("orbit", "moon", "earth"))
    assert orbit.swing_s == moon.swing_s == earth.swing_s
    assert f"{moon.scale_kg:.1f}" == "12.4" and earth.scale_kg == 75
    assert [f"{f.sag_cm:.0f}" for f in (earth, moon)] == ["82", "14"]


def test_two_weights_set_the_chair_and_the_springs_agree():
    assert f"{engine.STIFFNESS_N_M:.0f}" == "1020" and f"{engine.CHAIR_KG:.1f}" == "10.2"
    assert f"{250 * LB:.1f}" == "113.4"
    pound_per_inch = LB * 9.80665 / 0.0254
    springs = 2 * 2.85 * pound_per_inch
    assert f"{springs:.0f}" == "998" and f"{pound_per_inch:.0f}" == "175"
    assert f"{100 * (1 - springs / engine.STIFFNESS_N_M):.0f}" == "2"


def test_between_the_two_weights_the_formula_reads_up_to_six_tenths_too_much():
    off = [engine.weigh_kg(seconds / engine.TIMED) - pounds * LB for pounds, seconds in engine.CALIBRATION]
    assert off[0] == pytest.approx(0, abs=1e-9) and off[-1] == pytest.approx(0, abs=1e-9)
    assert all(kg > 0 for kg in off[1:-1]) and f"{max(off):.1f}" == "0.6"


def test_four_times_the_moving_mass_takes_twice_as_long():
    assert engine.period_s(40.0, 1000.0) == pytest.approx(2 * engine.period_s(10.0, 1000.0))
    assert weighinorbit_figures(PAGE).swing_s == pytest.approx(
        engine.period_s(engine.CHAIR_KG + 75, engine.STIFFNESS_N_M)
    )


def test_ten_loose_kilograms_make_the_reading_too_large_and_tight_straps_help():
    soft = weighinorbit_figures(replace(PAGE, loose_kg=10.0))
    tight = weighinorbit_figures(replace(PAGE, loose_kg=10.0, loose_hz=4.0))
    assert f"{soft.chair_kg:.1f}" == "75.8" and f"{soft.extra_kg:.1f}" == "0.8"
    assert f"{tight.extra_kg:.1f}" == "0.2"


def test_something_loose_always_reads_too_much_and_goes_further_than_the_chair():
    for person in engine.PERSON_KG:
        for loose in (1.0, 10.0, engine.LOOSE_KG[1]):
            for hz in (engine.LOOSE_HZ[0], 3.0, engine.LOOSE_HZ[1]):
                f = weighinorbit_figures(engine.Setup(person_kg=person, loose_kg=loose, loose_hz=hz))
                assert f.extra_kg > 0 and 1 < f.sway < 1.4


def test_the_container_half_full_of_water_fits_if_it_sloshes_at_almost_two_hertz():
    assert f"{WET * LB:.1f}" == "8.6" and f"{READ * LB:.1f}" == "10.9"
    reads = {hz: engine.weigh_kg(engine.swing_s(WET * LB, (WET - DRY) * LB, hz)) / LB for hz in (1.75, 1.8, 1.85)}
    assert reads[1.75] > reads[1.8] > READ > reads[1.85]
    assert reads[1.8] == pytest.approx(READ, abs=0.15)


def test_a_tenth_of_a_second_costs_kilograms_and_more_swings_help():
    late = {swings: weighinorbit_figures(replace(PAGE, swings=swings)).late_kg for swings in (1, 3, 7)}
    assert [f"{late[k]:.1f}" for k in (1, 3, 7)] == ["9.6", "3.2", "1.3"]
    f = weighinorbit_figures(PAGE)
    # The page's rule of thumb, 2·(M₀ + m)·Δt/(n·T).
    assert late[3] == pytest.approx(2 * (engine.CHAIR_KG + 75) * engine.HAND_S / f.timed_s, rel=0.02)


def test_skylab_s_tenth_of_a_per_cent_asks_for_thousandths_of_a_second():
    f = weighinorbit_figures(PAGE)
    assert f"{1000 * SKYLAB * 75:.0f}" == "75"
    late = 2 * math.pi * math.sqrt((engine.CHAIR_KG + 75 * (1 + SKYLAB)) / engine.STIFFNESS_N_M) - f.swing_s
    assert f"{1000 * 3 * late:.1f}" == "2.4"
    assert [f"{pounds * LB:.1f}" for pounds in LOST] == ["1.4", "2.7"]


@pytest.mark.parametrize("code", CODES)
def test_every_language_says_the_same_figures(code: str):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["weighinorbit"]
    said = json.dumps(page, ensure_ascii=False).replace("\u00a0", " ").replace(",", ".")
    for figure in ("1.82 s", "75.8", "8.6 kg", "10.9 kg", "1.8 Hz", "82 cm", "14 cm", "1020 N/m", "998 N/m", "10.2 kg"):
        assert figure in said, figure
    for figure in ("113.4 kg", "0.6 kg", "3.2 kg", "2.4", "0.1 %", "75 g", "1.4", "2.7 kg", "1973", "1966"):
        assert figure in said, figure


def test_chair_and_loose_part_move_by_their_springs():
    setup = replace(PAGE, loose_kg=20.0, loose_hz=1.5)
    f = weighinorbit_figures(setup)
    own = 20 * (2 * math.pi * 1.5) ** 2
    dt = 1e-4
    for seconds in (0.3, 0.8, 1.7):
        before, now, after = (engine.moment(f, seconds + k * dt) for k in (-1, 0, 1))
        chair = (after.chair_m - 2 * now.chair_m + before.chair_m) / dt**2
        loose = (after.loose_m - 2 * now.loose_m + before.loose_m) / dt**2
        pull = own * (now.loose_m - now.chair_m)
        assert (engine.CHAIR_KG + 55) * chair == pytest.approx(-engine.STIFFNESS_N_M * now.chair_m + pull, rel=1e-5)
        assert 20 * loose == pytest.approx(-pull, rel=1e-5)


def test_the_clock_runs_from_the_first_pass_through_the_middle():
    f = weighinorbit_figures(PAGE)
    start = engine.moment(f, 0.0)
    assert start.chair_m == engine.AMPLITUDE_M == pytest.approx(0.111125)
    assert (start.clock_s, start.counted) == (0.0, 0)
    gate = engine.moment(f, f.swing_s / 4)
    assert gate.chair_m == pytest.approx(0, abs=1e-12) and gate.clock_s == 0
    assert engine.moment(f, 1.3 * f.swing_s).counted == 1
    end = engine.moment(f, f.run_s)
    assert end.chair_m == pytest.approx(0, abs=1e-12)
    assert end.clock_s == pytest.approx(f.timed_s) and end.counted == 3


@pytest.mark.parametrize("swings", range(1, 8))
def test_the_last_swing_is_counted_whatever_the_rounding(swings: int):
    for person in (30.0, 47.3, 75.0, 110.0):
        f = weighinorbit_figures(engine.Setup(person_kg=person, swings=swings))
        assert engine.moment(f, f.run_s).counted == swings


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"person_kg": 29.0}, "30 to 110 kg"),
        ({"loose_kg": 21.0}, "0 to 20 kg"),
        ({"loose_hz": math.nan}, "1.5 to 6 Hz"),
        ({"swings": 8}, "1 to 7 swings"),
        ({"swings": 2.5}, "number of swings is whole"),
        ({"where": "mars"}, "in orbit, on the Moon or on the Earth"),
    ],
)
def test_it_refuses_what_the_sliders_cannot_give(change: dict[str, object], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_it_refuses_a_time_before_the_chair_is_let_go():
    with pytest.raises(ValueError, match="not before the chair is let go"):
        engine.moment(weighinorbit_figures(PAGE), -0.1)


def test_the_checks_hold():
    found = {r.key: r for r in results("weighinorbit")}
    assert list(found) == ["springs", "hundred", "people", "blade", "loose", "moon"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    said = {
        "springs": ("998", "1020", 0),
        "hundred": ("4.422", "4.402", 3),
        "people": ("29.5", "29.8", 1),
        "blade": ("18.7", "18.7", 1),
        "loose": ("75.8", "75.8", 1),
        "moon": ("12.5", "12.4", 1),
    }
    for key, (expected, measured, digits) in said.items():
        assert (f"{found[key].expected:.{digits}f}", f"{found[key].measured:.{digits}f}") == (expected, measured)
    assert f"{100 * found['hundred'].deviation:.1f}" == "0.5"
    assert (70 / 0.05, f"{math.sqrt(70 / 0.05):.1f}") == (1400, "37.4")
    assert [f"{pounds * LB:.1f}" for pounds in (100, 195.4)] == ["45.4", "88.6"]
