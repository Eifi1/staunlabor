"""Round the Moon and home (the page ``freereturn``): the figures its texts state, the ways against what does not depend on the steps (the
Jacobi constant, half the step, the mirror), every ending, the refusals and the check cases."""

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import freereturn as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import circumlunar_flight as e
from staunlabor.domain.experiments.circumlunar_flight import Setup, figures, misses

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: What the sources say and the model does not work out: the hours the burn behind the Moon saved (Mission Report, "about 9 hours"), the
#: seconds of the first burn (NASA SP-4029, 34.23 s) and the load at the corridor's steep edge (Note 69-FM-180, "12g undershoot").
SAVED_H, BURN_S, LOAD_G = 9, 34, 12
WORDS = {
    SAVED_H: ("neun", "nine", "nueve", "neuf", "nove", "kilenc", "九"),
    LOAD_G: ("Zwölffachen", "twelve", "doce", "douze", "dodici", "tizenkét", "十二"),
}


def _outcome(**changes: float | str) -> str:
    return figures(Setup(**changes)).flight.outcome  # type: ignore[arg-type]


def _askew_deg(course: str) -> float:
    """How far off a right angle a course crosses the line from the Earth through the Moon, behind the Moon."""
    pair, z, turn = e._course(Setup(course))  # type: ignore[arg-type]
    z = e._pushed(pair, e._coast(pair, z, e.TURN_H * 3600), turn)
    while True:
        h = e._stride(pair, z)
        after = e._step(pair, z, h)
        if z[0] > pair.moon and z[1] * after[1] <= 0:
            z = e._step(pair, z, h * z[1] / (z[1] - after[1]))
            return abs(math.degrees(math.atan(z[2] / z[3])))
        z = after


def test_the_landing_course_misses_the_earth() -> None:
    assert Setup() == Setup("landing", 404_400.0, 770.0, 0.0, 58.8)
    shown = figures(Setup())
    flight = shown.flight
    assert (flight.outcome, flight.angle_deg, flight.entry_km_s) == ("miss", None, None)
    assert f"{flight.moon_km:.0f} {flight.home_h:.1f} {flight.earth_km:.0f}" == "117 151.2 14541"
    assert f"{shown.turn_m_s:.1f} {shown.launch_km_s:.2f}" == "-4.9 10.96"
    # Three days on the way out, and the page's "just before the Moon" for 76 h.
    assert 76 < flight.moon_h < 78


def test_a_push_of_twelve_metres_a_second_brings_it_home() -> None:
    shown = figures(Setup())
    assert shown.needed_m_s is not None
    assert shown.window_m_s is not None
    assert f"{shown.needed_m_s:.2f} {100 * shown.window_m_s:.0f}" == "12.05 7"
    home = figures(Setup(push_m_s=12.05)).flight
    assert home.outcome == "home"
    assert home.angle_deg is not None
    assert f"{home.home_h:.1f} {home.angle_deg:.1f} {home.moon_km:.0f}" == "154.5 6.4 725"
    # The window's two edges, flown.
    half = shown.window_m_s / 2
    assert [_outcome(push_m_s=shown.needed_m_s + d) for d in (-half - 0.02, half + 0.02)] == ["shallow", "steep"]


def test_waiting_costs_more() -> None:
    needed = {hour: figures(Setup(push_h=hour)).needed_m_s for hour in (28.0, 58.8, 76.0)}
    assert [f"{push:.0f}" for push in needed.values()] == ["5", "12", "47"]


def test_the_free_return_comes_home_without_a_push() -> None:
    shown = figures(Setup("free"))
    assert shown.flight.outcome == "home"
    assert shown.flight.angle_deg == pytest.approx(e.AIM_DEG, abs=0.01)
    assert shown.flight.moon_km == pytest.approx(770, abs=0.01)
    assert shown.needed_m_s == pytest.approx(0, abs=1e-3)
    assert f"{shown.flight.home_h / 24:.1f} {shown.without_moon_h:.0f} {shown.without_moon_h / 24:.0f}" == "6.4 386 16"


def test_the_trick_is_the_right_angle_behind_the_moon() -> None:
    assert 0 < _askew_deg("free") < 0.1
    # The mirror image of the way out ends as high as it began, above the air: the free return is a shade askew to meet it.
    assert e.START_KM > e.EARTH_KM + e.AIR_KM
    assert f"{_askew_deg('landing'):.0f}" == "3"


def test_the_moons_distance_matters() -> None:
    assert f"{figures(Setup(distance_km=384_400.0)).needed_m_s:.1f}" == "15.3"


def test_every_ending_is_there() -> None:
    assert [_outcome(push_m_s=push) for push in (-8.0, 5.0, 12.0, 12.05, 20.0)] == [
        "moon",
        "miss",
        "shallow",
        "home",
        "steep",
    ]
    struck = figures(Setup(push_m_s=-8.0)).flight
    assert (struck.moon_km, struck.earth_km) == (0, None)
    hour, x, y = struck.path[-1]
    assert hour == struck.home_h
    assert math.hypot(x - 404_400.0, y) == pytest.approx(e.MOON_KM, abs=1e-3)


def test_the_chart_is_the_flight_and_leaves_out_what_strikes_the_moon() -> None:
    heights = misses(Setup(), (-8.0, 0.0, 12.05))
    assert heights[0] is None
    assert heights[1:] == [figures(Setup(push_m_s=push)).flight.earth_km for push in (0.0, 12.05)]


def test_the_way_keeps_its_jacobi_constant() -> None:
    pair, z, _ = e._course(Setup("free"))

    def jacobi(z: e.State) -> float:
        pulls = e.GM_EARTH / e._far(z, pair.earth) + e.GM_MOON / e._far(z, pair.moon)
        return (z[2] ** 2 + z[3] ** 2 - pair.turn**2 * (z[0] ** 2 + z[1] ** 2)) / 2 - pulls

    before = jacobi(z)
    for _ in range(400):
        z = e._step(pair, z, e._stride(pair, z))
        assert jacobi(z) == pytest.approx(before, abs=1e-5)


def test_half_the_step_changes_nothing_the_page_shows(monkeypatch: pytest.MonkeyPatch) -> None:
    before = figures(Setup())
    monkeypatch.setattr(e, "SHARE", 0.01)
    after = figures(Setup())
    assert after.flight.earth_km == pytest.approx(before.flight.earth_km, abs=1)
    assert after.flight.home_h == pytest.approx(before.flight.home_h, abs=1e-3)
    assert after.needed_m_s == pytest.approx(before.needed_m_s, abs=1e-3)


@pytest.mark.parametrize("distance", e.DISTANCE_KM)
@pytest.mark.parametrize("aim", e.AIM_KM)
@pytest.mark.parametrize("hour", e.PUSH_H)
def test_the_button_brings_the_ship_home_wherever_it_is_offered(distance: float, aim: float, hour: float) -> None:
    needed = figures(Setup("landing", distance, aim, 0.0, hour)).needed_m_s
    if needed is not None:
        assert figures(Setup("landing", distance, aim, round(needed, 2), hour)).flight.outcome == "home"


@pytest.mark.parametrize(
    ("changes", "says"),
    [
        ({"course": "home"}, "course must be landing or free"),
        ({"distance_km": 300_000.0}, "distance_km must be 356500 to 406700"),
        ({"aim_km": 100.0}, "aim_km must be 150 to 5000"),
        ({"push_m_s": math.nan}, "push_m_s must be -10 to 60"),
        ({"push_h": 80.0}, "push_h must be 28 to 76"),
    ],
)
def test_it_refuses_what_lies_outside(changes: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Setup(**changes)  # type: ignore[arg-type]


def test_the_check_cases_hold() -> None:
    assert len(checks.CASES) == 6
    for case in results("freereturn"):
        assert abs(case.deviation) <= case.tolerance, case.key


def _words(code: str) -> dict:
    text = (LOCALES / f"exhibits/freereturn/{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    return json.loads(text)["experiments"]


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_these_figures_in_every_language(code: str) -> None:
    words = _words(code)
    page, cases = words["freereturn"], words["checks"]["cases"]["freereturn"]
    comma = code in ("es", "fr", "it", "hu")

    def there(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, (code, number)

    there(page["at"]["apollo"], str(BURN_S))
    assert WORDS[SAVED_H][CODES.index(code)] in page["computed"]["left_out"]
    assert WORDS[LOAD_G][CODES.index(code)] in page["model"]["corridor"]
    there(page["sweet"]["mirror"], "0.1°", "3°", "14,500" if code == "en" else "14 500")
    there(page["sweet"]["early"], "5 m/s", "12 m/s", "47 m/s", "7 cm/s", "28 h", "58.8 h", "76 h")
    there(page["sweet"]["moon"], "16")
    there(page["model"]["alone"], "386 h", "16", "6.4")
    there(page["model"]["corridor"], *(f"{edge}°" for edge in e.CORRIDOR_DEG))
    there(page["model"]["real"], "12.1 m/s", "11.5 m/s", "15.3 m/s")
    there(page["computed"]["steps"], "6555 km", "28 h", "117 km")
    there(page["model"]["air_intro"], "122 km")
    # The six cases' own numbers.
    there(cases["start_speed"]["why"], "10.96 km/s")
    there(cases["rescue"]["why"], "12.05 m/s", "5", "6")
    there(cases["coast_home"]["why"], "154.5 h")
    there(cases["air_speed"]["why"], "11.01 km/s")
    there(cases["no_moon"]["why"], "386.1 h")
    there(cases["no_moon"]["step"], "269,200 km" if code == "en" else "269 200 km")


def test_the_reports_numbers_are_turned_into_the_texts() -> None:
    foot = 0.3048
    # 37.8 ft/s; from the tank's failure to the burn; its hour from the end of the burn for the Moon.
    assert f"{37.8 * foot:.1f}" == "11.5"
    burn, tank, start = 61 + 29 / 60 + 44 / 3600, 55 + 54 / 60 + 53 / 3600, 2 + 41 / 60 + 47 / 3600
    assert f"{burn - tank:.1f} {burn - start:.1f}" == "5.6 58.8"
    assert f"{400_000 * foot / 1000:.0f} {36_210.6 * foot / 1000:.2f}" == "122 11.04"
    assert f"{checks._start_speed():.2f} {152 - start:.0f}" == "10.97 149"
    half = 1 / (2 / e.START_KM - figures(Setup()).launch_km_s ** 2 / e.GM_EARTH)
    assert round(half, -2) == 269_200
    rescued = figures(Setup(push_m_s=12.05)).flight
    assert rescued.entry_km_s is not None
    assert f"{rescued.entry_km_s:.2f}" == "11.01"
    assert f"{100 * (12.054 / (37.8 * foot) - 1):.0f} {100 * (rescued.home_h / (152 - start) - 1):.0f}" == "5 3"
