"""The boat that is fastest while nobody pulls (the page ``rowingboat``): the figures its texts state, the steady stroke against a plain
stepping of the two masses with the force between them, its limits, the refusals and the checks."""

import itertools
import json
import math
import re
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import rowing_surge as engine
from staunlabor.domain.experiments.rowing_surge import Figures, Setup, at, figures, run

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/rowingboat"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
STILL = Setup(travel_m=0)
#: Leão and others 2025, men: 33.65 strokes a minute, 15.40 km/h; the scatter, %, and the span within a stroke, km/h.
RACED = Setup(rate=33.65, speed_m_s=15.4 / 3.6)
RACE_SCATTER_PCT = 14.13
RACE_SPAN_KMH = 5.78
#: Kleshnev, "Power in rowing" (ISBS 2000): the legs' share of the power, all rowers, %.
LEGS_PCT = 45.2
#: Loschner and Smith (ISBS 1999), 28 strokes a minute: the seat's two ends, m.
SEAT_M = (-0.06, 0.45)


def _shown(s: Setup) -> Figures:
    return figures(s, run(s))


def _after(s: Setup) -> float:
    """How long after the blades came out the boat is fastest, s; negative: before."""
    return _shown(s).fastest_s - run(s).drive_s


def test_the_page_starts_with_a_rower_six_times_as_heavy_as_the_boat() -> None:
    assert astuple(PAGE) == (84, 14, 0.5, 34, 4.3)
    assert PAGE.crew_kg / PAGE.hull_kg == 6
    assert engine.DRAG == 3.19
    assert engine.DRIVE_SHARE == 0.4
    assert engine.DRIVE_STEPS + engine.GLIDE_STEPS == 500
    assert engine.RACE_M == 2000


def test_the_boat_is_fastest_after_the_blades_have_come_out() -> None:
    shown = _shown(PAGE)
    assert f"{_after(PAGE):.2f} {shown.fastest_m_s:.1f} {shown.slowest_m_s:.1f}" == "0.47 5.1 3.1"
    assert 0 < shown.slowest_s < run(PAGE).drive_s
    assert f"{shown.crew_slowest_m_s:.1f} {shown.crew_fastest_m_s:.1f} {shown.surge_m_s:.2f}" == "3.9 4.7 0.81"
    # Nobody pulls then, and the two together get slower.
    r = run(PAGE)
    glide = [m for m in r.moments if m.t_s >= r.drive_s]
    assert all(m.pull_n == 0 for m in glide)
    assert all(a.both_m_s > b.both_m_s for a, b in itertools.pairwise(glide))


def test_with_a_rower_who_sits_still_it_is_fastest_while_they_pull() -> None:
    shown = _shown(STILL)
    assert f"{-_after(STILL):.2f} {shown.slowest_m_s:.1f} {shown.fastest_m_s:.1f}" == "0.07 4.0 4.6"
    assert shown.surge_m_s == 0
    assert shown.crew_fastest_m_s == shown.fastest_m_s
    # And with twenty strokes a minute at the same mean speed.
    assert -0.1 < _after(replace(PAGE, rate=20)) < 0


def test_a_boat_heavier_than_the_rower_is_fastest_between_the_strokes_too_only_less() -> None:
    heavy = replace(PAGE, hull_kg=100)
    assert heavy.hull_kg > heavy.crew_kg
    assert _after(heavy) == pytest.approx(0.48, abs=0.005)
    light, slow = _shown(PAGE), _shown(heavy)
    assert slow.fastest_m_s - slow.slowest_m_s < 0.6 * (light.fastest_m_s - light.slowest_m_s)


def test_at_racing_pace_it_is_fastest_after_the_pull_and_at_a_slow_stroke_before_its_end() -> None:
    assert all(_after(replace(PAGE, rate=rate)) > 0.4 for rate in (24, 28, 34, 40))
    assert _after(RACED) > 0.4
    assert all(_after(replace(PAGE, rate=rate)) < 0 for rate in (20, 22))


def test_the_jerking_costs_power_and_time() -> None:
    shown = _shown(PAGE)
    assert f"{shown.drag_w:.0f} {shown.steady_w:.0f} {shown.race_s:.1f}" == "270 254 9.7"
    assert f"{_shown(STILL).race_s:.1f}" == "1.2"
    assert shown.waste_pct == pytest.approx(100 * (1 - shown.steady_w / shown.drag_w))
    # At the same power the even boat goes so much faster that it is home by so much sooner.
    even = (shown.drag_w / engine.DRAG) ** (1 / 3)
    assert shown.loss_pct == pytest.approx(100 * (even - 4.3) / even)
    assert shown.race_s == pytest.approx(2000 / 4.3 - 2000 / even)
    assert f"{LEGS_PCT:.0f}" == "45"


def test_dudhias_example() -> None:
    assert (4**3 + 6**3) / 2 == 140
    assert 5**3 == 125
    assert math.isclose(0.2 * 80 / 20, 0.8)


def test_the_stroke_against_the_races() -> None:
    raced = _shown(RACED)
    assert f"{RACE_SCATTER_PCT:.1f} {raced.scatter_pct:.1f}" == "14.1 14.9"
    assert f"{RACE_SPAN_KMH / 3.6:.1f} {raced.fastest_m_s - raced.slowest_m_s:.1f}" == "1.6 2.0"
    less, more = (_shown(replace(RACED, travel_m=d)).scatter_pct for d in (0.4, 0.6))
    assert f"{less:.1f} {more:.1f}" == "12.3 17.6"
    assert f"{100 * (SEAT_M[1] - SEAT_M[0]):.0f}" == "51"


def test_the_stroke_ends_as_it_began_and_keeps_its_mean() -> None:
    for s in (PAGE, STILL, Setup(40, 10, 0.7, 16, 6), Setup(120, 10, 0.7, 44, 2.5)):
        r = run(s)
        first, last = r.moments[0], r.moments[-1]
        assert last.hull_m_s == pytest.approx(first.hull_m_s, abs=1e-9)
        assert (last.t_s, last.way_m) == pytest.approx((60 / s.rate, s.speed_m_s * 60 / s.rate))
        assert (first.reach, last.reach) == pytest.approx((0, 0), abs=1e-12)
        assert at(r, r.drive_s).reach == pytest.approx(1)
        share = s.crew_kg / (s.crew_kg + s.hull_kg)
        for m in r.moments[::50]:
            assert m.both_m_s == pytest.approx(share * m.crew_m_s + (1 - share) * m.hull_m_s)


def test_a_plain_stepping_of_the_two_masses_gives_the_same_stroke() -> None:
    """Boat and rower each with its own forces, the rower's feet pushing as his way in the boat asks, over many strokes from a wrong start."""
    r = run(PAGE)
    stroke, drive = 60 / 34, r.drive_s
    glide = stroke - drive
    peak = max(m.pull_n for m in r.moments)
    crew, hull = PAGE.crew_kg, PAGE.hull_kg
    steps = 10_000
    dt = stroke / steps

    def feet(t: float) -> float:
        """How the rower's speed in the boat changes, m/s²."""
        if t < drive:
            return 0.5 / drive * math.tau / drive * math.sin(math.tau * t / drive)
        return -0.5 / glide * math.tau / glide * math.sin(math.tau * (t - drive) / glide)

    boat = 3.0
    speeds: list[float] = []
    # The wrong start is forgotten within a few strokes: thirty are plenty.
    for _ in range(30):
        speeds = []
        for i in range(steps):
            t = (i + 0.5) * dt
            pull = peak * math.sin(math.pi * t / drive) if t < drive else 0.0
            outside = pull - 3.19 * boat * boat
            # The rower is pushed with ``crew·(boat' + feet)``; the boat has the rest.
            boat += (outside - crew * feet(t)) / (crew + hull) * dt
            speeds.append(boat)
    assert sum(speeds) / steps == pytest.approx(4.3, abs=1e-3)
    assert max(speeds) == pytest.approx(_shown(PAGE).fastest_m_s, abs=1e-3)
    assert min(speeds) == pytest.approx(_shown(PAGE).slowest_m_s, abs=1e-3)


def test_finer_steps_change_nothing_one_sees(monkeypatch: pytest.MonkeyPatch) -> None:
    before = astuple(_shown(PAGE))
    monkeypatch.setattr(engine, "DRIVE_STEPS", 800)
    monkeypatch.setattr(engine, "GLIDE_STEPS", 1200)
    assert astuple(_shown(PAGE)) == pytest.approx(before, rel=1e-2)


def test_at_every_end_of_the_sliders_the_status_line_holds() -> None:
    """The boat never stops, is slowest while they pull, and fastest well off the moment the blades come out."""
    ends = itertools.product((40, 120), (10, 100), (0, 0.35, 0.7), (16, 30, 44), (2.5, 6))
    for s in itertools.starmap(Setup, ends):
        shown, r = _shown(s), run(s)
        assert shown.slowest_m_s > 0.1
        assert shown.fastest_m_s < 9.5
        assert 0.005 < shown.slowest_s < r.drive_s
        assert abs(shown.fastest_s - r.drive_s) > 0.005


def test_a_moment_lies_between_two_steps() -> None:
    r = run(PAGE)
    assert at(r, -1) == r.moments[0]
    assert at(r, 9) == r.moments[-1]
    a, b = r.moments[100], r.moments[101]
    assert at(r, (a.t_s + b.t_s) / 2).hull_m_s == pytest.approx((a.hull_m_s + b.hull_m_s) / 2)
    with pytest.raises(ValueError, match="t_s must be a number"):
        at(r, math.nan)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"crew_kg": 39}, "crew_kg must be 40 to 120"),
        ({"hull_kg": 101}, "hull_kg must be 10 to 100"),
        ({"travel_m": -0.1}, "travel_m must be 0 to 0.7"),
        ({"rate": 45}, "rate must be 16 to 44"),
        ({"speed_m_s": math.nan}, "speed_m_s must be 2.5 to 6"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words: dict[str, dict[str, str]] = json.loads(text)["experiments"]["rowingboat"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["100"],
        ("sweet", "numbers"): ["84", "14", "3.9", "4.7", "3.1", "5.1", "0.47"],
        ("sweet", "still"): ["0.07", "4.0", "4.6", "20"],
        ("sweet", "cost"): ["270", "254", "2000", "9.7", "1.2", "45"],
        ("model", "share_numbers"): ["80", "0.2", "0.8", "84", "14", "0.81"],
        ("model", "drag"): ["80"],
        ("model", "power_numbers"): ["1", "4", "6", "140", "5", "125"],
        ("model", "measured"): ["2000", "14.1", "14.9", "1.6", "2.0", "50", "40", "12.3", "60", "17.6"],
        ("computed", "solved"): ["500"],
        ("computed", "chosen"): ["3.19", "40", "51", "50"],
        ("play", "rate_hint"): ["34"],
        ("play", "hull_kg_hint"): ["14"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("rowingboat")
    assert [r.key for r in shown] == ["ratio", "scatter", "waste", "slow", "fast", "surge"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["4", "14.1", "6.2", "1.4", "2.4", "0.81"]
    # The steps of the derived one, as its words give them.
    assert f"{60 / 34:.2f} {0.6 * 60 / 34:.2f} {2 * 0.5 / (0.6 * 60 / 34):.2f}" == "1.76 1.06 0.94"
