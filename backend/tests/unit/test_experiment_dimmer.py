"""The dimmer's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: what gets through at each setting of the dial, the four
quarters of a half wave, the light by the rule of thumb and as measured on real lamps, the resistor of old, the voltage's
jump and the light's ripple; the closed form of the light against a step-by-step run; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dimmer_figures as figures
from staunlabor.domain.experiments import phase_dimmer as dimmer

pytestmark = pytest.mark.unit

PAGE = dimmer.Dimmer()
#: What real filament lamps gave at about half the effective voltage, by the US Department of Energy's CALiPER report 3.1.
MEASURED_LIGHT_AT_HALF = 0.15
#: The ripple in America, percent: the review's range at 60 Hz.
AMERICAN_PCT = (6, 10)


def at(blocked: float, edge: str = "leading", lag: float = dimmer.FILAMENT_MS) -> dimmer.DimmerFigures:
    return figures(dimmer.Dimmer(blocked, edge, lag))


def test_the_page_starts_with_half_of_every_half_wave_blocked_and_a_filament_of_60_w():
    assert (PAGE.blocked_deg, PAGE.edge, PAGE.lag_ms) == (90, "leading", 10.5)
    assert (dimmer.MAINS_V, dimmer.MAINS_HZ, dimmer.LAMP_W, dimmer.LIGHT_POWER) == (230, 50, 60, 3.4)
    # A half wave takes 10 ms: a hundred of them a second.
    assert at(180).dark_ms == 10 and 1000 / at(180).dark_ms == 100


def test_half_the_time_blocked_is_half_the_power_and_under_a_third_of_a_filament_s_light():
    f = at(90)
    assert f.dark_ms == 5 and f.lamp_w == pytest.approx(30) and f.share == pytest.approx(0.5)
    assert f"{f.rms_v:.0f} {f.jump_v:.0f} {100 * f.light:.0f}" == "163 325 31"
    assert (f.on_deg, f.off_deg) == (90, 180)


def test_the_first_and_the_last_quarter_of_a_half_wave_carry_9_per_cent_each_and_the_middle_ones_41():
    through = [at(45 * k).share for k in range(5)]
    assert [f"{100 * (a - b):.0f}" for a, b in itertools.pairwise(through)] == ["9", "41", "41", "9"]
    assert at(45).dark_ms == 2.5
    assert [f"{100 * at(a).share:.0f}" for a in (45, 135)] == ["91", "9"]
    # The integral of the square of the sine, summed.
    n = 20_000
    for blocked in (30, 45, 90, 113, 150):
        a = math.radians(blocked)
        h = (math.pi - a) / n
        assert at(blocked).share == pytest.approx(
            2 / math.pi * h * sum(math.sin(a + (i + 0.5) * h) ** 2 for i in range(n))
        )


def test_the_end_blocked_instead_of_the_beginning_gives_the_same_power():
    for blocked in (0, 20, 90, 135, 180):
        front, back = at(blocked), at(blocked, "trailing")
        assert (front.share, front.rms_v, front.jump_v) == (back.share, back.rms_v, back.jump_v)
    assert at(60, "trailing").on_deg == 0 and at(60, "trailing").off_deg == pytest.approx(120)


def test_at_half_the_voltage_the_rule_of_thumb_gives_9_per_cent_of_the_light_where_15_were_measured():
    assert f"{100 * 0.5**dimmer.LIGHT_POWER:.0f} {100 * MEASURED_LIGHT_AT_HALF:.0f}" == "9 15"


def test_a_resistor_would_burn_12_w_to_leave_the_lamp_30_and_15_at_the_worst():
    f = at(90)
    assert f"{f.resistor_w:.0f}" == "12"
    worst = max((at(a / 10).resistor_w, a / 10) for a in range(1801))
    assert f"{worst[0]:.1f}" == "15.0" and f"{at(worst[1]).lamp_w:.0f}" == "15"
    # Of what lamp and resistor take together, half is burnt there.
    assert worst[0] / (worst[0] + at(worst[1]).lamp_w) == pytest.approx(0.5, abs=1e-3)
    assert at(0).resistor_w == 0


def test_the_filament_s_light_swings_by_15_per_cent_uncut_and_29_at_half():
    assert f"{100 * (at(0).ripple or 0):.0f} {100 * (at(90).ripple or 0):.0f}" == "15 29"
    # Without a cut the light is a pure sine about its mean: the closed formula of a lag.
    assert at(0).ripple == pytest.approx(1 / math.hypot(1, 2 * math.pi * 100 * 0.0105), rel=1e-9)
    # With the same lag at 60 Hz the model would give more than the review does.
    america = 100 / math.hypot(1, 2 * math.pi * 120 * 0.0105)
    assert f"{america:.0f}" == "13" and america > AMERICAN_PCT[1]


def test_without_a_lag_the_light_is_out_for_as_long_as_the_switch_is_open():
    quick = dimmer.Dimmer(lag_ms=0)
    assert [dimmer.light_at(quick, p) for p in (10, 89)] == [0, 0]
    assert dimmer.light_at(quick, 90) == 2 and at(90, lag=0).ripple == 1
    # The least lag the slider sets leaves nearly nothing of it either.
    assert (at(90, lag=0.5).ripple or 0) > 0.9999


def test_the_more_lag_the_calmer_and_the_more_blocked_the_less_calm():
    by_lag = [at(90, lag=lag).ripple or 0 for lag in (0, 0.5, 2, 10.5, 50)]
    assert by_lag == sorted(by_lag, reverse=True)
    by_dial = [at(a).ripple or 0 for a in range(0, 180, 5)]
    assert by_dial == sorted(by_dial)


@pytest.mark.parametrize(
    ("blocked", "edge", "lag"), [(90, "leading", 10.5), (70, "trailing", 3), (130, "leading", 0.5)]
)
def test_the_light_stepped_through_time_is_the_same(blocked: float, edge: str, lag: float):
    d = dimmer.Dimmer(blocked, edge, lag)
    f = figures(d)
    n = 9000
    dt = 10 / n
    light = 0.0
    run: list[float] = []
    for _ in range(12):
        run = []
        for i in range(n):
            phase = 180 * (i + 0.5) / n
            power = 2 * math.sin(math.radians(phase)) ** 2 if f.on_deg <= phase <= f.off_deg else 0.0
            # Exact over the step for a power held still.
            light = power + (light - power) * math.exp(-dt / lag)
            run.append(light)
    for i in range(0, n, 450):
        assert dimmer.light_at(d, 180 * (i + 1) / n) == pytest.approx(run[i], abs=2e-3)
    assert f.ripple == pytest.approx((max(run) - min(run)) / (max(run) + min(run)), abs=1e-3)
    # On the average the light is what gets through.
    assert sum(run) / n == pytest.approx(f.share, abs=1e-3)
    # And it repeats every half wave.
    assert dimmer.light_at(d, 200) == pytest.approx(dimmer.light_at(d, 20))


@pytest.mark.parametrize("edge", dimmer.EDGES)
def test_the_dial_s_ends(edge: str):
    full, none = at(0, edge), at(180, edge)
    assert full.share == full.light == 1 and full.jump_v == 0 and full.lamp_w == 60
    assert none.share == none.light == none.resistor_w == 0 and none.ripple is None
    assert none.jump_v == pytest.approx(0, abs=1e-9)
    assert dimmer.light_at(dimmer.Dimmer(180, edge), 90) == 0


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"blocked_deg": -1}, "degrees, is 0 to 180"),
        ({"blocked_deg": 181}, "degrees, is 0 to 180"),
        ({"lag_ms": math.nan}, "ms, is 0 to 50"),
        ({"lag_ms": 51}, "ms, is 0 to 50"),
        ({"edge": "both"}, "one of leading, trailing"),
    ],
)
def test_refuses_what_no_control_sets(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        dimmer.Dimmer(**change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("dimmer")}
    assert set(found) == {"nearly_all", "nearly_none", "jump", "ripple", "half", "resistor"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['nearly_all'].measured:.2f} {found['nearly_none'].measured:.2f}" == "97.12 2.88"
    assert f"{found['jump'].measured:.1f} {found['ripple'].measured:.2f}" == "325.3 14.99"
    assert f"{found['half'].expected:.1f} {found['resistor'].expected:.2f}" == "162.6 12.43"
    # The steps written out.
    assert f"{60 / 230:.3f} {60 / 230 / math.sqrt(2):.3f} {230 - 162.6:.1f}" == "0.261 0.184 67.4"
