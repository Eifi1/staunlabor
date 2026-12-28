"""Shaken uphill (the page ``shakerfeed``): the figures its texts state, the closed forms against a plain stepping of the equations, the
steady shake at the bounds, what friction does to a part pulled and a part braked, the refusals and the checks."""

import json
import math
import re
from dataclasses import astuple, replace
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks import cases, results
from staunlabor.domain.experiments import vibratory_feeder as engine
from staunlabor.domain.experiments.vibratory_feeder import Setup, figures, moment, most_swing_mm, speed_mm_s, steady

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/shakerfeed"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
PAGE = Setup()
HOP = replace(PAGE, swing_mm=0.5)
ALONG = replace(PAGE, shake_deg=0.0)
G = 9.80665


def _stepped(p: Setup, shakes: int = 40, steps: int = 20000) -> float:
    """The mean speed, mm/s, from small steps in time: Coulomb friction, a flight, a landing without a bounce."""
    omega, r = 2 * math.pi * p.rate_hz, p.swing_mm / 1000
    slope, shake = math.radians(p.slope_deg), math.radians(p.shake_deg)
    dt = 1 / p.rate_hz / steps
    u = height = sink = way = before = 0.0
    for i in range(shakes * steps):
        if i == (shakes // 2) * steps:
            before = way
        push = omega * omega * r * math.sin(omega * i * dt)
        press = G * math.cos(slope) - push * math.sin(shake)
        drive = push * math.cos(shake) - G * math.sin(slope)
        if height > 0 or press < 0:
            sink -= press * dt
            height += sink * dt
            u += drive * dt
            if height <= 0:
                brake = p.friction * abs(sink)
                u = 0.0 if abs(u) <= brake else u - math.copysign(brake, u)
                height = sink = 0.0
        else:
            grip = p.friction * press * dt
            free = u + drive * dt
            u = 0.0 if abs(free) <= grip else free - math.copysign(grip, free)
        way += u * dt
    return 1000 * (way - before) / ((shakes - shakes // 2) / p.rate_hz)


@pytest.mark.parametrize(
    "p", [PAGE, HOP, ALONG, Setup(6.0, 45.0, 0.3, 60.0, 0.25), Setup(1.0, 20.0, 0.1, 80.0, 0.7)], ids=str
)
def test_the_closed_forms_agree_with_small_steps(p: Setup) -> None:
    assert speed_mm_s(p) == pytest.approx(_stepped(p, 16, 4000), rel=0.01)


def test_the_page_starts_with_a_part_that_slides_uphill() -> None:
    assert astuple(PAGE) == (3, 30, 0.18, 50, 0.4)
    shown = figures(PAGE)
    assert f"{shown.speed_mm_s:.1f} {shown.way_mm:.2f} {shown.throw:.2f} {shown.push_g:.1f}" == "13.8 0.28 0.91 1.8"
    assert shown.flight == shown.rest == shown.hop_mm == 0
    assert f"{shown.steepest_deg:.1f} {shown.least_mm:.2f} {shown.most_mm:.1f}" == "7.3 0.04 0.5"


def _presses(p: Setup) -> dict[str, list[float]]:
    phases, found = steady(p), dict[str, list[float]]()
    for i in range(8000):
        share = (i + 0.5) / 8000
        at = phases[0].start + 2 * math.pi * share
        kind = next(phase.kind for phase in phases if at < phase.end)
        found.setdefault(kind, []).append(moment(p, phases, share).press)
    return found


def test_the_part_presses_harder_while_it_is_pulled_than_while_it_is_braked() -> None:
    presses = _presses(PAGE)
    mean = {kind: sum(found) / len(found) for kind, found in presses.items()}
    assert sorted(mean) == ["back", "forward"]
    assert f"{mean['back']:.2f} {mean['forward']:.2f}" == "1.26 0.79"
    every = [press for found in presses.values() for press in found]
    assert f"{max(every):.1f}" == "1.9"
    assert min(every) < 0.1
    # Along the track the press never changes.
    assert {round(press, 12) for found in _presses(ALONG).values() for press in found} == {
        round(math.cos(math.radians(3)), 12)
    }


def test_the_press_comes_from_the_track_s_acceleration_not_from_its_rise() -> None:
    phases = steady(PAGE)
    rising, sinking, up, down = [], [], [], []
    for i in range(2000):
        share = (i + 0.5) / 2000
        at = phases[0].start + 2 * math.pi * share
        press = moment(PAGE, phases, share).press
        (rising if math.cos(at) > 0 else sinking).append(press)
        (up if math.sin(at) < 0 else down).append(press)
    assert sum(rising) / len(rising) == pytest.approx(sum(sinking) / len(sinking), abs=2e-3)
    assert sum(up) / len(up) > 1.5 > 0.5 > sum(down) / len(down)


def test_shaken_along_the_track_it_goes_down_and_nowhere_on_the_level() -> None:
    assert f"{speed_mm_s(ALONG):.1f}" == "-10.8"
    assert figures(ALONG).steepest_deg == 0
    assert speed_mm_s(replace(ALONG, slope_deg=0.0)) == pytest.approx(0, abs=1e-9)
    # Without shaking the weakest friction holds on the steepest track.
    assert math.tan(math.radians(engine.SLOPE_MAX)) < 0.2


def test_the_direction_decides_between_down_and_up() -> None:
    speeds = {deg: speed_mm_s(replace(PAGE, shake_deg=float(deg))) for deg in range(61)}
    assert speeds[13] < 0 < speeds[14]
    assert max(speeds, key=lambda deg: speeds[deg]) == 49
    assert f"{speeds[49]:.0f}" == "24"
    # The chart's frame.
    assert min(speeds.values()) > -15 and max(speeds.values()) < 30


def test_a_wide_swing_makes_it_hop_and_faster() -> None:
    shown = figures(HOP)
    assert f"{shown.speed_mm_s:.0f} {100 * shown.flight:.0f} {shown.throw:.1f}" == "127 86 2.5"
    assert shown.hop_mm > 0.4


def test_at_equal_acceleration_slow_and_wide_is_twice_as_fast() -> None:
    quick, slow = replace(PAGE, swing_mm=0.1), replace(PAGE, swing_mm=0.4, rate_hz=25.0)
    assert figures(quick).push_g == pytest.approx(figures(slow).push_g)
    assert f"{speed_mm_s(quick):.1f}" == "5.7"
    assert speed_mm_s(slow) == pytest.approx(2 * speed_mm_s(quick))


def test_the_gentlest_shake_climbs_where_tan_alpha_is_below_mu_squared_tan_beta() -> None:
    limit = math.degrees(math.atan(PAGE.friction**2 * math.tan(math.radians(PAGE.shake_deg))))
    assert f"{limit:.1f}" == "5.3"
    for slope, up in ((limit - 0.2, True), (limit + 0.2, False)):
        alpha, beta, mu = math.radians(slope), math.radians(30), PAGE.friction
        scale = 1000 * G / (2 * math.pi * 30) ** 2
        plus = scale * (mu * math.cos(alpha) + math.sin(alpha)) / (math.cos(beta) + mu * math.sin(beta))
        minus = scale * (mu * math.cos(alpha) - math.sin(alpha)) / (math.cos(beta) - mu * math.sin(beta))
        assert (plus < minus) is up
        still = Setup(slope, 30.0, 0.999 * min(plus, minus), 30.0, mu)
        assert [phase.kind for phase in steady(still)] == ["rest"]
        # A hair above the smaller of the two only one kind of slide is there.
        moved = replace(still, swing_mm=min(plus, minus) * 1.0005)
        assert {phase.kind for phase in steady(moved)} == {"rest", "forward" if up else "back"}
        assert (speed_mm_s(moved) > 0) is up


def test_the_steady_shake_repeats_itself_and_nothing_leaves_the_drawing() -> None:
    for slope, shake, rate, friction in product(
        (0.0, 3.0, 8.0), (0.0, 15.0, 45.0, 60.0), (25.0, 60.0, 100.0), (0.2, 0.8)
    ):
        least = Setup(slope, shake, 0.05, rate, friction)
        for swing in (0.05, most_swing_mm(least)):
            p = replace(least, swing_mm=swing)
            phases = steady(p)
            assert sum(phase.end - phase.start for phase in phases) == pytest.approx(2 * math.pi)
            first, last = moment(p, phases, 0.0), moment(p, phases, 1.0)
            assert last.part_mm_s == pytest.approx(first.part_mm_s, abs=1e-6)
            assert last.way_mm * rate == pytest.approx(speed_mm_s(p), abs=1e-6)
            if slope == 0:
                assert speed_mm_s(p) > -1e-6
            shown = [moment(p, phases, i / 60) for i in range(61)]
            assert max(m.across_mm + m.height_mm for m in shown) < 0.6


def test_the_steepest_slope_is_where_the_climb_ends() -> None:
    steepest = figures(PAGE).steepest_deg
    assert (
        speed_mm_s(replace(PAGE, slope_deg=steepest - 0.05)) > 0 > speed_mm_s(replace(PAGE, slope_deg=steepest + 0.05))
    )
    assert figures(HOP).steepest_deg == engine.SLOPE_MAX
    assert figures(Setup(3.0, 30.0, 0.05, 25.0, 0.4)).steepest_deg == 0


def test_the_paper_s_longest_flight_bounds_the_swing() -> None:
    assert f"{engine.THROW_MAX:.3f}" == "3.297"
    p = Setup(3.0, 45.0, 0.05, 100.0, 0.4)
    most = most_swing_mm(p)
    assert most < 0.5
    assert replace(p, swing_mm=most)
    with pytest.raises(ValueError, match="a flight must be over within one shake"):
        replace(p, swing_mm=most + 0.01)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"slope_deg": 9}, "slope_deg must be 0 to 8"),
        ({"shake_deg": -1}, "shake_deg must be 0 to 60"),
        ({"swing_mm": 0}, "swing_mm must be 0.05 to 0.5"),
        ({"rate_hz": math.nan}, "rate_hz must be 25 to 100"),
        ({"friction": 0.1}, "friction must be 0.2 to 0.8"),
    ],
)
def test_what_is_out_of_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=re.escape(says)):
        replace(PAGE, **change)
    with pytest.raises(ValueError, match="share must be 0 to 1"):
        moment(PAGE, steady(PAGE), 1.1)


@pytest.mark.parametrize("code", CODES)
def test_every_language_states_the_same_figures(code: str) -> None:
    text = (LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " ")
    words = json.loads(text)["experiments"]["shakerfeed"]
    point = "," if code in ("es", "fr", "it", "hu") else "."
    stated = {
        ("sweet", "answer"): ["1.26", "0.79"],
        ("sweet", "along"): ["10.8"],
        ("sweet", "caption"): ["3", "13", "49", "24"],
        ("sweet", "hops"): ["0.5", "127"],
        ("model", "numbers"): ["0.91", "1.9", "0.5", "2.5", "86"],
        ("model", "limit"): ["5.3", "7.3"],
        ("model", "rate"): ["0.1", "50", "5.7", "0.4", "25"],
        ("model", "trials"): ["20", "2.5", "1.5"],
        ("play", "friction_hint"): ["0.4"],
    }
    for (part, key), wanted in stated.items():
        found = set(re.findall(rf"\d+(?:\{point}\d+)?", words[part][key]))
        assert {figure.replace(".", point) for figure in wanted} <= found, f"{part}.{key}"


def test_the_checks_hold() -> None:
    shown = results("shakerfeed")
    assert [r.key for r in shown] == ["climbs", "slips", "level", "half", "sideways", "least"]
    for r in shown:
        assert r.deviation <= r.tolerance, r.key
    assert [f"{r.measured:.3f}" for r in shown] == ["0.498", "-0.065", "0.209", "0.500", "-0.271", "0.042"]
    by_key = {case.key: case.setting for case in cases("shakerfeed")}
    assert f"{engine.throw_number(Setup(**by_key['half'])):.4f} {by_key['half']['swing_mm']:.3f}" == "1.3685 0.272"  # type: ignore[arg-type]
    assert f"{figures(Setup(**by_key['sideways'])).push_g:.0f}" == "20"  # type: ignore[arg-type]
    # What the texts say of the paper's trials: a wooden block within a fifth of the theory.
    assert any("within 20%" in source.quote for r in shown for source in r.sources)
