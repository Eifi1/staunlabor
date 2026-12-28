"""The room felt out with light (the page ``lidar``): the figures its texts state, single flashes against geometry done by hand, the clock's
errors, what several places know together, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import time_of_flight as engine
from staunlabor.domain.experiments.time_of_flight import Setup, figures, flight_ns, mapped, reach_m, scan

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/lidar"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
MIRROR = replace(PAGE, pane="mirror", error_ns=0)
#: SLAMTEC's data sheet of the RPLIDAR S2, v2.0, Figure 2-1: "White object: 0.05-30 meters", "Black object: 0.05-10 meters", "Sample
#: Rate 32kHz", "Scanning Frequency 10Hz", "Accuracy ±30mm".
SHEET = {"white_m": 30, "black_m": 10, "samples_s": 32_000, "turns_s": 10, "accuracy_cm": 3}


def _far(echo: engine.Echo) -> float:
    return sum(math.dist(a, b) for a, b in zip(echo.way, echo.way[1:], strict=False))


def test_a_time_is_twice_the_distance() -> None:
    assert [f"{flight_ns(m):.1f}" for m in (1.5, 3, 15, 10)] == ["10.0", "20.0", "100.1", "66.7"]
    assert f"{flight_ns(0.01):.2f} {100 * engine.C_M_NS:.0f}" == "0.07 30"
    # Another flash leaves after 31 microseconds, while light needs over 400 times less for ten metres and back.
    pause_ns = 1e9 / SHEET["samples_s"]
    assert f"{pause_ns / 1000:.0f}" == "31"
    assert 400 < pause_ns / flight_ns(10) < 500
    assert 1 / SHEET["turns_s"] == 0.1


def test_a_nanosecond_is_fifteen_centimetres() -> None:
    assert f"{100 * figures(replace(PAGE, error_ns=1)).error_m:.0f}" == "15"
    assert f"{100 * figures(PAGE).error_m:.1f}" == "3.0"
    assert PAGE.error_ns == 0.2
    # The dots scatter by just that along the beam, and are off neither way.
    off = [
        math.dist(echo.dot, echo.way[0]) - _far(echo)
        for turn in range(1, 21)
        for echo in scan(PAGE, turn)
        if echo.dot is not None
    ]
    assert len(off) == 7200
    assert math.sqrt(sum(d * d for d in off) / len(off)) == pytest.approx(figures(PAGE).error_m, rel=0.03)
    assert sum(off) / len(off) == pytest.approx(0, abs=0.001)


def test_without_an_error_of_the_clock_every_dot_stands_where_the_light_was_thrown_back() -> None:
    for pane in ("white", "black", "glass"):
        for echo in scan(replace(PAGE, pane=pane, error_ns=0)):  # type: ignore[arg-type]
            assert echo.time_ns == pytest.approx(flight_ns(_far(echo)))
            if echo.dot:
                assert echo.dot == pytest.approx(echo.way[-1])


def test_every_flash_meets_something_wherever_the_scanner_stands() -> None:
    for x in range(3, 78, 2):
        for y in range(3, 39, 5):
            for pane in ("white", "glass", "mirror"):
                for echo in scan(Setup(x / 10, y / 10, pane, 0)):  # type: ignore[arg-type]
                    (x1, y1), (x2, y2) = engine.SEGMENTS[echo.segment]
                    end = echo.way[-1]
                    assert math.dist(end, (x1, y1)) + math.dist(end, (x2, y2)) == pytest.approx(
                        math.dist((x1, y1), (x2, y2))
                    )


def test_black_is_seen_from_a_third_as_far() -> None:
    assert figures(PAGE).black_m == pytest.approx(PAGE.reach_m / 3) == pytest.approx(3)
    assert reach_m(SHEET["white_m"], 0.1) == pytest.approx(SHEET["black_m"])
    # Twice as far, a quarter of the light: a quarter of the brightness is seen half as far.
    assert reach_m(9, engine.WHITE / 4) == pytest.approx(4.5)
    assert round(engine.WHITE / engine.BLACK, 9) == 9
    assert figures(PAGE).lost == 0
    black = replace(PAGE, pane="black")
    assert (figures(black).lost, figures(black).dots) == (47, 313)
    # From 3.05 m not one flash comes back from the partition; closer they do.
    assert {e.dot for e in scan(black) if e.segment == 0} == {None}
    assert figures(replace(black, x_m=3.0)).lost == 0


def test_glass_answers_twice_and_lets_the_rest_through() -> None:
    glass = replace(PAGE, pane="glass", error_ns=0)
    f = figures(glass)
    assert (f.own, f.ghosts) == (2, 0)
    behind = [e for e in scan(glass) if e.kind == "behind"]
    assert len(behind) == 45 == sum(e.segment == 0 for e in scan(PAGE)) - 2
    assert all(e.way[-1][0] > 5.05 for e in behind)
    # From below the partition's end no flash meets it straight on.
    assert figures(replace(glass, y_m=3.5)).own == 0


def test_a_mirror_sets_the_left_wall_a_second_time_outside_the_room() -> None:
    left = engine.SEGMENTS.index(((0.0, 5.0), (0.0, 0.0)))
    ghosts = [e for e in scan(MIRROR) if e.kind == "ghost" and e.dot]
    assert len(ghosts) == figures(MIRROR).ghosts == 37
    for e in ghosts:
        assert e.dot is not None
        # As far behind the mirror as the wall is before it, at the same height.
        assert e.dot == pytest.approx((2 * 5.05 - e.way[-1][0], e.way[-1][1]))
        assert e.dot[0] > 8 or e.segment != left
    assert any(e.segment == left for e in ghosts)
    # The page draws the room up to 10.4 m.
    farthest = [e.dot[0] for x in (0.3, 2, 5) for e in scan(replace(MIRROR, x_m=x, reach_m=30)) if e.dot]
    assert max(farthest) == pytest.approx(10.1)


def test_two_places_know_more_than_one_and_three_can_know_all() -> None:
    other = replace(PAGE, x_m=6.5)
    assert [f"{100 * mapped(p):.0f}" for p in ([PAGE], [PAGE, other])] == ["69", "94"]
    assert mapped([replace(PAGE, x_m=x, y_m=3.8) for x in (0.3, 4.5, 7.7)]) == 1
    assert mapped([]) == 0
    # What is seen in the mirror adds nothing.
    assert mapped([MIRROR]) < mapped([PAGE])
    assert max(round(math.dist(a, b) / engine.PIECE_M) for a, b in engine.SEGMENTS) == 32


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"x_m": 0.2}, r"x_m must be 0\.3 to 7\.7"),
        ({"y_m": math.nan}, r"y_m must be 0\.3 to 3\.8"),
        ({"pane": "wood"}, "pane must be white, black, glass or mirror"),
        ({"error_ns": 2.1}, "error_ns must be 0 to 2"),
        ({"reach_m": 31}, "reach_m must be 3 to 30"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)  # type: ignore[arg-type]


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["lidar"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("model", "time_numbers"): ["30", "10", "1.5", "100", "15"],
        ("model", "error_numbers"): ["1", "15", str(SHEET["accuracy_cm"]), "0.2"],
        ("model", "reach"): ["90"],
        ("model", "caption"): ["60", "10", "90"],
        ("model", "black"): ["10", "9", "3", "47", "360", "30"],
        ("model", "glass"): ["2", "360"],
        ("model", "mirror"): ["10.1"],
        ("model", "places"): ["69", "6.5", "94"],
        ("sweet", "fast"): ["3", "20", "1", "0.07"],
        ("sweet", "caption"): ["1.5", "3", "4.5"],
        ("sweet", "still"): ["32", "000", "31", "10", "67", "400"],
        ("sweet", "other"): ["2008"],
        ("computed", "rays"): ["360"],
        ("computed", "strength"): ["1"],
        ("computed", "pane"): ["92", "1"],
        ("computed", "known"): ["25"],
        ("play", "hint"): ["12", "6"],
        ("play", "caption"): ["8", "5"],
    }
    for (part, key), numbers in stated.items():
        sentence = words[part][key].replace("32,000", "32 000")
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", sentence))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("lidar")
    assert [r.key for r in shown] == ["time", "black", "glass", "clock", "mirror", "slant"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.4g}" for r in shown] == ["16.66", "10", "2", "0.2001", "10.1", "21.21"]
