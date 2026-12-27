"""Power from the swell: every figure the page states, the buoy against its equation of motion stepped through time, the energy
that goes in and out, the refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import wave_power_buoy as w

pytestmark = pytest.mark.unit

PAGE = w.Buoy()
#: The page's buoy with the draught that brings it in step, as the button rounds it.
STEP = replace(PAGE, draft_m=13.8)


def best(buoy: w.Buoy) -> w.BuoyFigures:
    return w.figures(replace(buoy, brake=w.figures(buoy).best_brake))


def test_a_metre_of_the_page_s_wave_carries_18_kw():
    f = w.figures(PAGE)
    assert f"{f.flux_kw:.1f} {f.flux_kw:.0f} {f.length_m:.0f}" == "17.7 18 100"
    # Twice as high: four times as much; half as long again: half as much again.
    assert w.figures(replace(PAGE, height_m=3.0)).flux_kw / f.flux_kw == pytest.approx(4)
    assert w.figures(replace(PAGE, period_s=12.0)).flux_kw / f.flux_kw == pytest.approx(1.5)
    assert f"{w.figures(replace(PAGE, height_m=3.0)).flux_kw:.0f}" == "71"


def test_a_storm_carries_1700_kw_a_metre():
    # Wikipedia's 15 m and 15 s with its formula for a sea, 64π: half an even wave's, and its factor of 0.49, rounded up to 0.5.
    assert f"{w.RHO * w.G**2 / (64 * math.pi) / 1000:.2f}" == "0.49"
    assert f"{w.RHO * w.G**2 / (64 * math.pi) * 15**2 * 15 / 1e6:.1f}" == "1.7"


def test_at_the_start_the_buoy_is_too_quick_and_takes_27_kw():
    f = w.figures(PAGE)
    assert f"{f.own_s:.1f} {f.power_kw:.0f} {f.capture_m:.1f} {f.swing_m:.1f}" == "5.4 27 1.5 0.9"
    assert f"{f.best_brake:.0f} {best(PAGE).power_kw:.0f} {best(PAGE).capture_m:.1f}" == "561 73 4.1"


def test_in_step_it_takes_seven_times_as_much():
    f = w.figures(STEP)
    assert f"{w.figures(PAGE).tuned_m:.1f} {f.own_s:.1f} {f.power_kw:.0f}" == "13.8 8.0 190"
    assert f"{f.power_kw / w.figures(PAGE).power_kw:.0f}" == "7"
    # The push has fallen meanwhile: the bottom lies deeper.
    assert f"{w.figures(PAGE).push_kn:.0f} {f.push_kn:.0f}" == "433 249"
    assert f"{math.exp(-2 * math.pi / f.length_m * STEP.draft_m):.2f}" == "0.42"
    # A quarter of a period behind the wave, and further: 2.5 m against the wave's 0.75.
    assert f"{f.late:.2f} {f.swing_m:.1f}" == "0.25 2.5"
    assert f"{best(STEP).power_kw:.0f} {best(STEP).capture_m:.1f} {f.most_m:.1f}" == "217 12.3 15.9"
    assert best(STEP).capture_m > w.WIDE_M


def test_what_the_page_says_of_the_buoy():
    assert f"{w.AREA_M2:.1f} {w.ALONG_M:.1f}" == "78.5 2.1"
    mass_t = [w.RHO * w.AREA_M2 * d / 1000 for d in (5.0, 13.8)]
    assert [f"{m:.0f}" for m in mass_t] == ["403", "1111"]
    # The water around the bottom, which the model leaves out of the push: 13 % in step at 8 s.
    k = 2 * math.pi / w.figures(PAGE).length_m
    assert f"{100 * k * w.ALONG_M:.0f}" == "13"
    assert f"{w.figures(replace(PAGE, period_s=6.0)).length_m:.0f}" == "56"


def test_the_deep_water_the_wave_wants_is_112_m_at_12_s():
    assert f"{w.figures(replace(PAGE, period_s=12.0)).length_m / 2:.0f}" == "112"


def test_the_source_s_own_shape_for_so_deep_a_body_gives_7_8_s():
    # Kuchly et al.'s equation 3, continued to a body deeper than its radius: half an ellipsoid 13.8 m deep, 5 m in radius.
    radius = w.WIDE_M / 2
    ratio = STEP.draft_m / radius
    assert f"{ratio:.1f}" == "2.8"
    root = math.sqrt(ratio**2 - 1)
    shape = (root / ratio - math.acosh(ratio)) / (math.acosh(ratio) - ratio * root)
    along = 2 * STEP.draft_m / 3 * shape
    own = 2 * math.pi * math.sqrt((STEP.draft_m + along) / w.G)
    assert f"{along:.1f} {own:.1f} {w.figures(STEP).own_s:.1f}" == "1.3 7.8 8.0"


def test_small_waves_reach_the_limit_and_high_ones_do_not():
    low, high = best(replace(STEP, height_m=0.5)), best(replace(STEP, height_m=3.0))
    assert f"{low.capture_m:.1f} {low.most_m:.1f} {high.capture_m:.1f}" == "15.9 15.9 7.2"
    assert low.swing_m < w.MOST_SWING_M == pytest.approx(high.swing_m)
    # A higher wave still brings more power.
    assert high.power_kw > best(STEP).power_kw


def test_the_power_is_what_a_buoy_stepped_through_time_gives_the_brake():
    for buoy in (PAGE, STEP, w.Buoy(3.0, 11.0, 9.0, 700.0)):
        f = w.figures(buoy)
        omega = 2 * math.pi / buoy.period_s
        mass = w.RHO * w.AREA_M2 * (buoy.draft_m + w.ALONG_M) / 1000
        stiff = w.RHO * w.G * w.AREA_M2 / 1000

        def push(z: float, u: float, t: float, buoy=buoy, f=f, omega=omega, mass=mass, stiff=stiff) -> float:
            return (f.push_kn * math.cos(omega * t) - (f.waves + buoy.brake) * u - stiff * z) / mass

        z, u, dt, steps = w.heights(buoy, 0)[1], 0.0, buoy.period_s / 2000, 2000
        u = (w.heights(buoy, 1e-5)[1] - w.heights(buoy, -1e-5)[1]) / 2e-5
        taken = furthest = 0.0
        for n in range(steps):
            u += dt / 2 * push(z, u, n * dt)
            z += dt * u
            taken += buoy.brake * u * u * dt
            furthest = max(furthest, abs(z))
            u += dt / 2 * push(z, u, (n + 1) * dt)
            assert z == pytest.approx(w.heights(buoy, (n + 1) * dt)[1], abs=0.01)
        assert taken / buoy.period_s == pytest.approx(f.power_kw, rel=5e-3)
        assert furthest == pytest.approx(f.swing_m, rel=5e-3)


def test_no_setting_beats_the_limit_nor_the_best_brake():
    for height in (0.5, 1.5, 5.0):
        for period in (6.0, 8.0, 12.0):
            for draft in (3.0, 6.8, 13.8, 35.0):
                buoy = w.Buoy(height, period, draft)
                top = best(buoy)
                assert top.within and top.capture_m <= top.most_m * (1 + 1e-12)
                assert w.BRAKE[0] <= top.best_brake <= w.BRAKE[1]
                for k in range(41):
                    f = w.figures(replace(buoy, brake=10 * 250 ** (k / 40)))
                    assert not f.within or f.power_kw <= top.power_kw * (1 + 1e-9)


def test_at_the_limit_the_buoy_s_own_waves_carry_off_as_much_as_it_takes():
    f = best(replace(STEP, height_m=0.5, draft_m=w.figures(PAGE).tuned_m))
    speed = 2 * math.pi / 8 * f.swing_m
    assert f.waves * speed**2 / 2 == pytest.approx(f.power_kw)
    assert f.late == pytest.approx(0.25)


def test_every_period_can_be_met():
    drafts = [w.figures(replace(PAGE, period_s=t)).tuned_m for t in w.PERIOD_S]
    assert [f"{d:.1f}" for d in drafts] == ["6.8", "33.7"]
    assert all(w.DRAFT_M[0] <= d <= w.DRAFT_M[1] for d in drafts)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"height_m": 5.1}, "0.5 to 5 m high"),
        ({"period_s": 5.0}, "6 to 12 s"),
        ({"draft_m": math.nan}, "3 to 35 m deep"),
        ({"brake": 0.0}, "10 to 2500 kN"),
    ],
)
def test_what_the_page_has_no_slider_for_is_refused(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_moment_that_is_none_is_refused():
    with pytest.raises(ValueError, match="number of seconds"):
        w.heights(PAGE, math.inf)


def test_the_checks_hold():
    found = results("wavepower")
    assert [r.key for r in found] == ["flux", "sea", "length", "own", "widest", "short"]
    assert all(r.deviation <= r.tolerance for r in found)
    assert [r.key for r in found if r.derived] == ["own", "short"]
