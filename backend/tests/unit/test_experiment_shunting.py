"""The wagon on the hump (the page ``shunting``): the figures its texts state, the closed forms against a run stepped in time and a touch
of two wagons with springs between them, where the hump's energy goes, the refusals and the checks."""

import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import railway_shunting as engine
from staunlabor.domain.experiments.railway_shunting import Setup, at, figures

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/shunting"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
RIGHT = replace(PAGE, release_m_s=figures(PAGE).right_m_s)
EMPTY = 22
#: What the sources say. M. Kache, "Lehrbrief Fahrdynamik (Teil 02)" (TU Dresden, 2020), Section 4.3: P. Lukaszewicz's tests, "fWF0 ≈
#: 0,0010" full and "0,0014" empty, and "um 0,0005 je 5 K Temperaturdifferenz zu 0 °C". OTIF INF. 1 (2019), no. 3: "30 kJ per buffer".
#: German Wikipedia, "Ablaufberg": "Typisch sind Höhen um zwei Meter, das Gefälle … beträgt 30 bis 60 Promille". AVV, Anlage 10:
#: "größer als 12 km/h". DE 102005012814 A1: "1,5 m/s nicht überschreiten".
STATED = {
    "full": 1.0,
    "empty": 1.4,
    "frost": 0.5,
    "frost_deg": 5,
    "buffer_kj": 30,
    "slope": (30, 60),
    "hard_km_h": 12,
    "touch": 1.5,
}
#: Kache's exercise 6 (TU Dresden, 2019): a loaded wagon with the mass factor 1.04 down 2.5 m, "6, 9 m/s".
SPIN = {"factor": 1.04, "high_m": 2.5, "m_s": 6.9}


def _with_touch(speed: float, **change: float) -> Setup:
    """The page's yard with the brake set for a touch at ``speed``."""
    s = replace(PAGE, **change)
    return replace(s, release_m_s=math.sqrt(speed**2 + 2 * engine.G * s.resistance_permille / 1000 * s.distance_m))


def test_after_a_right_touch_both_roll_at_half_the_speed_and_half_the_energy_is_in_the_buffers() -> None:
    f = figures(RIGHT)
    assert (f.touch_m_s, f.together_m_s, f.buffers_kj, f.motion_kj) == pytest.approx((1.5, 0.75, 45, 45))
    assert f.buffers_kj == pytest.approx(80 * 1.5**2 / 2 / 2)
    assert STATED["touch"] == engine.TARGET_M_S


def test_twice_the_speed_is_four_times_the_energy() -> None:
    assert figures(_with_touch(3)).buffers_kj == pytest.approx(180)
    assert f"{figures(PAGE).most_m_s:.2f} {figures(replace(PAGE, wagon_t=EMPTY)).most_m_s:.2f}" == "2.45 3.73"
    assert 4 * STATED["buffer_kj"] == engine.SURE_KJ
    for s in (PAGE, replace(PAGE, wagon_t=EMPTY), replace(PAGE, standing_t=37)):
        assert figures(
            _with_touch(figures(s).most_m_s, wagon_t=s.wagon_t, standing_t=s.standing_t)
        ).buffers_kj == pytest.approx(120)


def test_the_brake_reckons_back_from_the_goal() -> None:
    assert f"{figures(PAGE).right_m_s:.2f} {figures(replace(PAGE, resistance_permille=2)).right_m_s:.2f}" == "2.85 3.74"
    for distance in (50, 180, 400):
        for resistance in (0.5, 1.7, 3.5):
            s = Setup(distance_m=distance, resistance_permille=resistance)
            # The page's button stays within the slider, and the wagon does arrive.
            assert 1 <= figures(s).right_m_s <= 5.5
            assert figures(replace(s, release_m_s=figures(s).right_m_s)).touch_m_s == pytest.approx(1.5)


def test_the_page_starts_too_fast_for_the_buffers_and_stops_short_when_let_go_too_slowly() -> None:
    f = figures(PAGE)
    assert f"{f.touch_m_s:.2f} {f.buffers_kj:.0f}" == "3.18 202"
    assert f.buffers_kj > engine.SURE_KJ
    short = figures(replace(PAGE, release_m_s=2.0))
    assert (short.touch_m_s, short.buffers_kj, short.motion_kj) == (0, 0, 0)
    assert short.rolls_m == pytest.approx(4 / (2 * 9.81 * 0.001))
    after = at(replace(PAGE, release_m_s=2.0), 5000)
    assert (after.part, after.speed_m_s, after.pushed_m) == ("short", 0, 0)
    assert after.way_m == pytest.approx(100 + short.rolls_m)


def test_where_the_energy_of_the_hump_goes() -> None:
    f = figures(RIGHT)
    assert [f"{kj:.0f}" for kj in (f.hump_kj, f.brake_kj, f.rolling_kj, f.buffers_kj, f.motion_kj)] == [
        "1570",
        "1166",
        "314",
        "45",
        "45",
    ]
    for s in (PAGE, RIGHT, replace(PAGE, release_m_s=2.0), Setup(22, 90, 5.5, 50, 3.5), Setup(90, 22, 1, 400, 0.5)):
        f = figures(s)
        assert f.rolling_kj + f.brake_kj + f.buffers_kj + f.motion_kj == pytest.approx(f.hump_kj)
        # The brake only brakes, at every setting.
        assert f.entry_m_s > s.release_m_s
        assert f.brake_kj > 0


def test_twelve_kilometres_an_hour() -> None:
    f = figures(_with_touch(STATED["hard_km_h"] / 3.6))
    assert f"{f.touch_m_s:.2f} {f.buffers_kj:.0f} {f.buffers_kj / engine.SURE_KJ:.2f}" == "3.33 222 1.85"


def test_the_run_stepped_in_time_agrees() -> None:
    for s in (PAGE, RIGHT, Setup(22, 90, 5.5, 50, 3.5)):
        f = figures(s)
        w, dt = s.resistance_permille / 1000, 0.001
        brake = (f.entry_m_s**2 - s.release_m_s**2) / (2 * engine.BRAKE_M)
        way, v, t = 0.0, 0.0, 0.0
        while way < 100 + s.distance_m:
            pull = 9.81 * (0.04 - w) if way < 50 else -brake if 80 <= way < 100 else -9.81 * w
            v += pull * dt
            way += v * dt
            t += dt
            if abs(t % 20) < dt:
                assert at(s, t).way_m == pytest.approx(way, abs=0.1)
        assert t == pytest.approx(f.touch_s, rel=2e-3)
        assert v == pytest.approx(f.touch_m_s, rel=5e-3)


def test_the_buffers_hold_the_missing_energy_when_pressed_deepest() -> None:
    """Two wagons with a spring between them, stepped: whether it gives the energy back afterwards does not matter at that moment."""
    m1, m2, stiff, dt = 80.0, 35.0, 4000.0, 1e-5
    x1, x2, v1, v2, most = 0.0, 0.0, 1.5, 0.0, 0.0
    while v1 > v2:
        push = stiff * (x1 - x2)
        v1 -= push / m1 * dt
        v2 += push / m2 * dt
        x1 += v1 * dt
        x2 += v2 * dt
        most = stiff * (x1 - x2) ** 2 / 2
    f = figures(_with_touch(1.5, standing_t=35))
    assert (v1, most) == pytest.approx((f.together_m_s, f.buffers_kj), rel=1e-3)


def test_the_spin_of_the_wheels_would_cost_two_per_cent() -> None:
    without = math.sqrt(2 * 9.81 * SPIN["high_m"])
    assert f"{without / math.sqrt(SPIN['factor']):.1f}" == f"{SPIN['m_s']}"
    assert f"{100 * (1 - 1 / math.sqrt(SPIN['factor'])):.0f}" == "2"


def test_the_moments_follow_one_another_without_a_jump() -> None:
    for s in (PAGE, RIGHT, replace(PAGE, release_m_s=2.0), Setup(90, 22, 5.5, 50, 0.5)):
        f = figures(s)
        parts = []
        before = at(s, 0)
        for k in range(1, 2001):
            now = at(s, k / 2000 * f.end_s)
            parts += [now.part] if now.part not in parts else []
            assert 0 <= now.way_m - before.way_m <= 6.3 * f.end_s / 2000
            before = now
        assert parts == ["slope", "level", "brake", "track", "together" if f.touch_m_s else "short"]
        assert f.end_s - f.touch_s == pytest.approx(engine.AFTER_S)
    assert at(PAGE, -3) == at(PAGE, 0)
    assert (at(PAGE, 0).way_m, at(PAGE, 0).speed_m_s) == (0, 0)
    # Long after, both stand: u²/(2·g·w) further on.
    last = at(RIGHT, 9999)
    assert (last.speed_m_s, last.pushed_m) == pytest.approx((0, 0.75**2 / (2 * 9.81 * 0.001)))


def test_the_hump_is_as_the_sources_have_it() -> None:
    low, high = STATED["slope"]
    assert engine.HUMP_M == 2 and low <= 1000 * engine.SLOPE <= high
    assert Setup().resistance_permille == STATED["full"]


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"wagon_t": 21}, "wagon_t must be 22 to 90"),
        ({"standing_t": 91}, "standing_t must be 22 to 90"),
        ({"release_m_s": 5.6}, r"release_m_s must be 1 to 5\.5"),
        ({"distance_m": 49}, "distance_m must be 50 to 400"),
        ({"resistance_permille": math.nan}, r"resistance_permille must be 0\.5 to 3\.5"),
    ],
)
def test_a_setting_out_of_bounds_is_refused(change: dict[str, float], message: str) -> None:
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)
    with pytest.raises(ValueError, match="t_s must be a number"):
        at(PAGE, math.inf)


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_engines_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["shunting"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["80", "1.5", "0.75", "45"],
        ("sweet", "square"): ["180", "120", "2.45", "22", "3.73"],
        ("sweet", "caption"): ["120", "1.5"],
        ("sweet", "brake"): ["300", "2.85", "3.74"],
        ("model", "runners"): ["1.0", "1.4", "5", "0.5"],
        ("model", "where"): ["80", "1570", "1166", "314", "45"],
        ("model", "sure"): ["30", "120", "12", "80", "222"],
        ("computed", "chosen"): ["2", "40", "100", "20", "300", "1.5"],
        ("computed", "left_out"): ["2"],
        ("play", "wagon_t_hint"): ["22", "80"],
        ("scene", "hump"): ["2"],
    }
    for (part, key), numbers in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert found == {n.replace(".", point) for n in numbers}, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("shunting")
    assert [r.key for r in shown] == ["together", "buffers", "foot", "release", "full", "twelve"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.expected:.3g}" for r in shown] == ["0.75", "45", "6.14", "2.85", "2.45", "222"]
