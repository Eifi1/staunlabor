"""The lift lifts itself: the engine against the figures its page states.

Every figure in the page's sentences is asserted here: what the empty and the full lift take and give back, up and down, there
and back; the same car on a drum; the load at which both sides weigh the same; the counterweight whose hardest ride is easiest;
the grip and the counterweights it holds; the measured lift the two losses were fitted to; the refusals and the checks' figures.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import elevator_counterweight, liftweight_figures

pytestmark = pytest.mark.unit

E = elevator_counterweight
#: The paper's ropes: four, kg a metre, over the travel.
ROPES_KG = 4 * 0.569 * 25


def kw(watts: float | None) -> str:
    assert watts is not None
    return f"{watts / 1000:.1f}"


def test_the_empty_lift_gives_power_back_going_up_and_takes_more_coming_down():
    up, down = liftweight_figures(E.Ride()), liftweight_figures(E.Ride(way="down"))
    assert up.pull_kg == down.pull_kg == -360
    assert (kw(up.power_w), kw(down.power_w)) == ("-2.2", "5.4")
    assert up.ride_wh is not None and down.ride_wh is not None
    assert (f"{up.ride_wh:.1f}", f"{down.ride_wh:.1f}") == ("-15.3", "37.5")
    # Of what the way down took, two fifths come back on the way up.
    assert f"{-up.ride_wh / down.ride_wh:.2f}" == "0.41"
    assert f"{up.round_wh:.1f}" == "22.2" and up.round_wh == pytest.approx(down.round_wh)


def test_the_full_lift_is_the_other_way_round():
    up, down = liftweight_figures(E.Ride(800.0)), liftweight_figures(E.Ride(800.0, way="down"))
    assert up.pull_kg == 440
    assert (kw(up.power_w), kw(down.power_w)) == ("6.4", "-2.8")


def test_without_a_counterweight_the_motor_needs_more_than_three_times_as_much():
    full = liftweight_figures(E.Ride(800.0))
    assert kw(full.drum_w) == "23.0" and full.drum_w == E.worst_w(0.0)
    assert full.power_w is not None and f"{full.drum_w / full.power_w:.1f}" == "3.6"


def test_no_ride_there_and_back_ever_gains():
    for load in range(0, 801, 20):
        for weight in range(0, 1801, 20):
            f = liftweight_figures(E.Ride(float(load), float(weight)))
            assert f.round_wh is None or f.round_wh > 0
            assert (f.round_wh is None) == (f.power_w is None) == (f.ride_wh is None) == (not f.holds)


def test_with_360_kg_in_the_car_only_friction_is_left():
    for way in ("up", "down"):
        f = liftweight_figures(E.Ride(360.0, way=way))
        assert f.pull_kg == 0 and kw(f.power_w) == "1.0"
    # The friction is the weight of 80 kg: a difference as large as that runs by itself.
    assert E.FRICTION * E.RATED_KG == 80
    assert liftweight_figures(E.Ride(280.0)).power_w == pytest.approx(0, abs=1e-9)


def test_the_hardest_ride_is_easiest_with_the_car_and_half_the_load():
    assert min(range(0, 1801), key=E.worst_w) == 1400
    assert (kw(E.worst_w(1400.0)), kw(E.worst_w(1360.0)), kw(E.worst_w(1000.0))) == ("5.9", "6.4", "10.8")
    # The full car up and the empty one down are the hardest rides, whatever the counterweight.
    for weight in (900.0, 1000.0, 1360.0, 1400.0, 1800.0):
        assert E.worst_w(weight) == max(E.motor_w(way * (1000 + m - weight)) for m in (0, 400, 800) for way in (1, -1))


def test_the_page_s_counterweight_is_the_car_and_45_percent_of_the_load():
    # The usual 40 to 50 % (Wikipedia, "Elevator").
    assert E.Ride().weight_kg == E.CAR_KG + 0.45 * E.RATED_KG == 1360
    assert E.CAR_KG + 0.4 * E.RATED_KG < 1360 < E.CAR_KG + 0.5 * E.RATED_KG == 1400
    assert E.TRAVEL_M / E.SPEED_M_S == 25


def test_the_groove_holds_a_side_that_pulls_twice_as_hard():
    assert f"{E.GRIP:.2f}" == "2.04" and f"{math.degrees(E.WRAP_RAD):.2f}" == "139.87"
    assert f"{E.MU / math.sin(E.GROOVE_RAD / 2):.4f}" == "0.2924"
    empty, full = liftweight_figures(E.Ride()), liftweight_figures(E.Ride(800.0))
    assert (f"{empty.ratio:.2f}", f"{full.ratio:.2f}") == ("1.66", "1.62")
    assert f"{E.START:.2f}" == "1.22"


def test_too_light_or_too_heavy_a_counterweight_lets_the_rope_slip():
    # About 1080 to 1670 kg hold with every load.
    lightest, heaviest = liftweight_figures(E.Ride(800.0)).lightest_kg, liftweight_figures(E.Ride()).heaviest_kg
    assert (round(lightest, -1), round(heaviest, -1)) == (1080, 1670)
    assert (math.ceil(lightest), math.floor(heaviest)) == (1078, 1670)
    for weight, holds in ((1077.0, False), (1078.0, True), (1670.0, True), (1671.0, False)):
        assert all(liftweight_figures(E.Ride(float(m), weight)).holds for m in range(0, 801, 10)) is holds
    none = liftweight_figures(E.Ride(0.0, 0.0))
    assert none.ratio is None and not none.holds and none.power_w is None


def test_the_paper_s_limit_for_an_emergency_stop_would_leave_the_page_s_counterweight_inside():
    # The paper's 1.91: about 1150 to 1560 kg.
    lightest, heaviest = 1800 * E.START / 1.91, 1000 * 1.91 / E.START
    assert (round(lightest, -1), round(heaviest, -1)) == (1150, 1560)
    assert lightest < 1360 < heaviest


def test_the_two_losses_give_back_the_measured_lift():
    # 1800 kg, 2 m/s, 42 %: 4.5 times the page's rated load and speed.
    up, down = (liftweight_figures(E.Ride(0.0, 1336.0, way)).power_w for way in ("up", "down"))
    assert up is not None and down is not None
    assert (kw(4.5 * up), f"{4.5 * down / 1000:.0f}") == ("-9.0", "23")


def test_the_ropes_left_out_weigh_57_kg():
    assert round(ROPES_KG) == 57


@pytest.mark.parametrize(
    "change",
    [
        {"load_kg": -1.0},
        {"load_kg": 801.0},
        {"load_kg": math.nan},
        {"weight_kg": 1801.0},
        {"weight_kg": -1.0},
        {"way": "off"},
    ],
)
def test_what_is_no_ride_is_refused(change: dict[str, float | str]):
    with pytest.raises(ValueError, match=r"kg|up or down"):
        E.Ride(**change)  # type: ignore[arg-type]


def test_the_checks_hold_and_read_as_their_words_say():
    rows = {r.key: r for r in results("liftweight")}
    assert list(rows) == ["grip", "stop", "half", "up", "down", "even"]
    for row in rows.values():
        assert row.deviation <= row.tolerance, row.key
    assert f"{rows['stop'].measured:.2f}" == "1.62" and rows["half"].measured == 1400
    assert (round(rows["up"].measured, -1), round(rows["down"].measured, -1)) == (-9040, 22950)
    assert f"{rows['even'].expected:.0f}" == "981"


def test_every_language_names_the_page_s_figures():
    folder = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/liftweight"
    paths = sorted(folder.glob("*.json"))
    assert len(paths) == 7
    for path in paths:
        whole = json.loads(path.read_text(encoding="utf8"))["experiments"]
        words = whole["liftweight"]
        comma = path.stem in ("es", "fr", "it", "hu")
        limit = whole["checks"]["cases"]["liftweight"]["stop"]["why"]
        assert ("1,91" if comma else "1.91") in limit, path.stem
        for key, figures in {
            ("sweet", "answer"): ("23.0", "6.4"),
            ("sweet", "back"): ("360", "2.2", "5.4", "41"),
            ("sweet", "grip"): ("1080", "1670"),
            ("model", "power_numbers"): ("1360", "2.2", "5.4"),
            ("model", "grip_numbers"): ("2.04", "1.66"),
        }.items():
            text = words[key[0]][key[1]].replace("\u00a0", " ").replace("\u202f", " ")
            for figure in figures:
                assert (figure.replace(".", ",") if comma else figure) in text, f"{path.stem} {key} {figure}"
