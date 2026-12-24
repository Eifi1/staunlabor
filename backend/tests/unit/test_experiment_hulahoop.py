"""The hoop that does not fall (``hula_hoop.py``): the figures its page, its
checks and its docs state; the closed forms against the live run; the paper's
formulas by hand; and every way a run ends."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import hulahoop as checks
from staunlabor.domain.experiments import hula_hoop as e

PAGE = e.Setup()


def _launched(s: e.Setup) -> e.State:
    """The hoop as the page lets it go: straight outwards, at the launch's share of the beat."""
    return (0.0, s.launch * e.omega(s), e.START_M, 0.0, 0.0)


def _run(s: e.Setup, seconds: float = 60.0) -> tuple[float, e.State]:
    """The launched hoop after ``seconds`` or at its end, and when that was."""
    y, t = _launched(s), 0.0
    while t < seconds - 1e-9 and e.ended(s, y) is None:
        y, t = e.step(s, y, 0.1), t + 0.1
    return t, y


def _end(s: e.Setup, seconds: float = 60.0) -> e.End | None:
    return e.ended(s, _run(s, seconds)[1])


def test_the_page_starts_with_a_hoop_held_12_cm_below_the_waist() -> None:
    f = e.figures(PAGE)
    assert f.level_m is not None and round(-100 * f.level_m, 1) == 11.7
    assert f.slope_deg is not None and round(f.slope_deg, 1) == 11.7
    # The dummy pushes nearly five times as hard as the hoop weighs, and a fifth of that carries.
    assert f.push is not None and round(f.push, 1) == 4.9
    assert f.least_hz is not None and round(f.least_hz, 2) == 1.72
    assert round(-f.lag_deg, 1) == 2.6
    assert round(f.swing_s, 1) == 2.1
    assert (round(f.slowest, 2), round(f.fastest, 2)) == (0.54, 1.46)
    assert f.tipping_m is None
    # The dummy's hips are 32 cm across, a metre round; its waist 69 cm round.
    assert round(200 * e.profile("hourglass", -e.HIPS_M)[0]) == 32
    assert round(200 * math.pi * e.profile("hourglass", -e.HIPS_M)[0]) == 101
    assert round(200 * math.pi * e.WAIST_M) == 69


def test_what_the_page_says_it_assumes_is_what_the_engine_takes() -> None:
    assert (e.WAIST_M, e.HIPS_M, e.HOURGLASS_DEG, e.CONE_DEG, e.RESISTANCE) == (0.11, 0.25, 25, 14, 0.01)
    assert (e.DRIFT, e.STEP_S, e.START_M) == (0.15, 0.004, -0.1)


def test_the_live_run_settles_where_the_closed_form_says() -> None:
    for s in (PAGE, replace(PAGE, beat_hz=2.6, launch=0.8), replace(PAGE, hoop_m=1.1, swing_m=0.06)):
        _, y = _run(s, 120.0)
        held = e.level(s)
        assert held is not None and e.share(s, held) == pytest.approx(1)
        assert y[2] == pytest.approx(held, abs=2e-3)
        # What is left of its swing about being in step, in turning and in angle: under a twentieth of the beat.
        angle = 2 * math.sin(y[0] / 2) / (s.beat_hz * e.figures(s).swing_s)
        assert math.hypot(y[1] / e.omega(s) - 1, angle) < 0.05
    # In step it stays there: nothing moves but the turning.
    y = e.step(PAGE, e.settled(PAGE), 10.0)
    assert y[:3] == pytest.approx(e.settled(PAGE)[:3], abs=1e-4)
    assert y[3] == pytest.approx(2 * math.pi * 20)


def test_the_page_beat_carries_and_a_slower_one_does_not() -> None:
    assert _end(PAGE) is None
    assert _end(replace(PAGE, beat_hz=1.8)) is None
    assert _end(replace(PAGE, beat_hz=1.6)) == "down"
    least = e.least_beat(PAGE)
    assert least is not None
    assert e.level(replace(PAGE, beat_hz=least * 1.001)) is not None
    assert e.level(replace(PAGE, beat_hz=least * 0.999)) is None


def test_a_faster_beat_a_bigger_hoop_or_a_wider_swing_holds_it_higher() -> None:
    depths = [-100 * (e.level(replace(PAGE, beat_hz=b)) or 0) for b in (1.8, 2.0, 2.5, 3.0)]
    assert [round(d) for d in depths] == [17, 12, 7, 4]
    # Ten times the swing changes the height by 4 cm only.
    swings = [-100 * (e.level(replace(PAGE, swing_m=a)) or 0) for a in (0.01, 0.03, 0.1)]
    assert [round(d, 1) for d in swings] == [13.1, 11.7, 8.9]
    hoops = [e.least_beat(replace(PAGE, hoop_m=d)) or 0 for d in (0.6, 0.8, 1.0, 1.2)]
    assert [round(b, 2) for b in hoops] == [2.17, 1.72, 1.46, 1.29]


def test_the_weight_of_the_hoop_is_nowhere_and_the_lift_is_the_papers() -> None:
    # Zhu's equation 1 by hand, at 11.75 cm below the waist.
    r = math.sqrt(0.11**2 + (0.1174799 * math.tan(math.radians(25))) ** 2)
    tan = 0.1174799 * math.tan(math.radians(25)) ** 2 / r
    lift = (4 * math.pi) ** 2 * (0.03 - r + 0.4 * math.cos(math.atan(tan))) * tan / 9.80665
    assert lift == pytest.approx(1, abs=1e-6)
    assert e.share(PAGE, -0.1174799) == pytest.approx(lift)


def test_the_people_measured_chose_beats_a_little_above_the_least() -> None:
    """Balasubramaniam and Turvey's three hoops, on the page's assumed body and swing."""
    least = [e.least_beat(replace(PAGE, hoop_m=d)) or 0 for d, _ in e.CHOSEN]
    assert [round(b, 2) for b in least] == [1.71, 1.80, 1.90]
    assert [b for _, b in e.CHOSEN] == [1.84, 2.01, 2.19]
    ratios = [b / low for (_, b), low in zip(e.CHOSEN, least, strict=True)]
    assert [round(100 * (x - 1)) for x in ratios] == [8, 11, 15]
    # What the page's text gives of the hoops, 80, 75 and 70 cm.
    assert [round(100 * d) for d, _ in e.CHOSEN] == [80, 75, 70]


def test_a_wider_swing_catches_a_slower_launch() -> None:
    slowest = {a: e.figures(replace(PAGE, swing_m=a)).slowest for a in (0.01, 0.03, 0.05, 0.08)}
    assert {a: round(100 * s) for a, s in slowest.items()} == {0.01: 73, 0.03: 54, 0.05: 40, 0.08: 24}
    # The closed form leaves out the resistance and the sinking: right to a tenth of the beat.
    for swing, share in slowest.items():
        assert _end(replace(PAGE, swing_m=swing, launch=share + 0.1)) is None
        assert _end(replace(PAGE, swing_m=swing, launch=share - 0.1)) == "down"
    # At 80 per cent the page's swing catches it, at 40 it falls within two seconds.
    assert _end(replace(PAGE, launch=0.8)) is None
    t, y = _run(replace(PAGE, launch=0.4))
    assert e.ended(PAGE, y) == "down" and t < 2


def test_too_fast_a_launch_is_mostly_caught_but_not_always() -> None:
    ends = {x: _end(replace(PAGE, launch=x)) for x in (1.2, 1.4, 1.6, 1.8, 2.0)}
    assert ends == {1.2: None, 1.4: None, 1.6: None, 1.8: "down", 2.0: None}


def test_a_hoop_let_go_without_turning_loses_the_body() -> None:
    t, y = _run(replace(PAGE, launch=0.0))
    assert e.ended(PAGE, y) == "off" and t < 1


def test_a_straight_body_carries_nothing() -> None:
    s = replace(PAGE, body="straight", beat_hz=3.0)
    assert e.share(s, -0.1) == 0
    t, y = _run(s)
    # 15 cm at the drawing's 15 cm/s.
    assert e.ended(s, y) == "down" and t == pytest.approx(1.0, abs=0.11)
    f = e.figures(s)
    assert (f.level_m, f.least_hz, f.push, f.slope_deg, f.tipping_m) == (None,) * 5


def test_a_cone_has_one_height_that_tips() -> None:
    s = replace(PAGE, body="cone", beat_hz=1.9)
    tip = e.tipping(s)
    assert tip is not None and round(-100 * tip, 1) == 12.9
    assert e.share(s, tip) == pytest.approx(1)
    # Laid on at 10 cm, above it, the hoop climbs off; at 1.8 a second the height lies above it.
    assert _end(s) == "up"
    assert _end(replace(s, beat_hz=1.8)) == "down"
    assert e.figures(replace(s, beat_hz=2.4)).tipping_m is None
    assert e.figures(replace(s, beat_hz=1.5)).tipping_m is None
    assert e.level(s) is None and e.least_beat(s) is None


def test_the_hourglass_holds_and_the_curvature_says_so() -> None:
    held = e.level(PAGE)
    assert held is not None and e.firmness(PAGE, held) > 1
    # Above the height the hoop is carried with less than its weight, below with more.
    assert e.share(PAGE, held + 0.01) < 1 < e.share(PAGE, held - 0.01)
    # A centimetre changes the lift by about 6 per cent of the weight.
    assert round(100 * (e.share(PAGE, held - 0.01) - 1)) == 5
    assert round(100 * (1 - e.share(PAGE, held + 0.01))) == 6
    # For the smallest hoop the strongest place lies above the hips, where K passes one.
    small = replace(PAGE, hoop_m=0.6)
    strongest = max(range(0, 251), key=lambda mm: e.share(small, -mm / 1000))
    assert strongest == 224
    assert e.least_beat(small) == pytest.approx(2 / math.sqrt(e.share(small, -0.224)), rel=1e-5)
    assert e.firmness(small, 0.0) == math.inf


def test_the_papers_four_degrees_come_from_differentiating_the_push_too() -> None:
    """Zhu's Fig. 4: R_G = 1, R_H = 7.4, R_B = 2 cm, a resistance of 0.01, "≈ −4°"."""
    a, reach, r = 1.0, 5.4, 2.0
    ours = math.degrees(math.asin(0.01 * r * (a + reach) / (a * reach)))
    whole = math.degrees(math.asin(0.01 * r * (a + 3 * reach) / (a * reach)))
    assert (round(ours, 1), round(whole, 1)) == (1.4, 3.7)


def test_the_lag_solves_its_own_balance() -> None:
    for s in (PAGE, replace(PAGE, swing_m=0.01), replace(PAGE, hoop_m=1.2, swing_m=0.1)):
        for z in (-0.25, -0.1, 0.0):
            r = e.profile(s.body, z)[0]
            a, reach, delta = s.swing_m, s.hoop_m / 2 - r, e.lag(s, z)
            assert math.sin(delta) == pytest.approx(-0.01 * r * (a * math.cos(delta) + reach) / (a * reach))
            assert -0.2 < delta < 0


def test_the_hoop_rolls_by_less_than_it_goes_round() -> None:
    # ψ̇ = φ̇·(R − r)/R: some seven tenths of a turn about itself for every round.
    y = e.step(PAGE, e.settled(PAGE), 5.0)
    assert y[4] / (2 * math.pi * 10) == pytest.approx(0.693, abs=1e-3)


def test_a_beat_changed_on_the_way_is_followed_if_the_change_is_small() -> None:
    y = e.settled(PAGE)
    for beat, end in ((2.6, None), (1.5, "down")):
        s = replace(PAGE, beat_hz=beat)
        assert e.ended(s, e.step(s, y, 60.0)) == end


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"beat_hz": 0.4}, "circles a second"),
        ({"beat_hz": math.nan}, "circles a second"),
        ({"swing_m": 0.005}, "radius of"),
        ({"hoop_m": 1.3}, "across"),
        ({"launch": 2.1}, "launched at"),
        ({"launch": -0.1}, "launched at"),
        ({"body": "ball"}, "an hourglass"),
    ],
)
def test_a_setup_outside_its_bounds_is_refused(change: dict[str, float], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_run_is_bounded() -> None:
    for seconds in (-1.0, 601.0, math.nan):
        with pytest.raises(ValueError, match="a run is"):
            e.step(PAGE, _launched(PAGE), seconds)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_checks_hold(case: checks.Case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
