"""The twisting somersault (:mod:`staunlabor.domain.experiments.twisting_somersault`): every figure the page's prose
states, the paper's formulas, and the arms' work added up along the way."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import twist as checks
from staunlabor.domain.experiments import twisting_somersault as e

TURN = 2 * math.pi
#: Wikipedia's entry speed from the ten-metre platform, km/h, for the fall the flight time is compared with.
ENTRY_KM_H = 55


def test_the_pages_dive_tilts_twists_and_stops_again() -> None:
    f = e.figures(e.Diver())
    assert f.tilt_deg == pytest.approx(7.5, abs=0.05)
    assert f.per_somersault == pytest.approx(2.5, abs=0.05)
    assert f.twists_per_s == pytest.approx(2.5, abs=0.05)
    assert f.twists == pytest.approx(2.0, abs=1e-6)
    assert f.end_tilt_deg == pytest.approx(0.0, abs=1e-6)
    assert f.somersaults == pytest.approx(1.48, abs=0.005)
    assert f.back_s == pytest.approx(0.89, abs=0.005)
    assert f.finished


def test_the_arms_bring_a_third_more_energy_and_the_somersault_hardly_slows() -> None:
    f = e.figures(e.Diver())
    assert f.energy_j == pytest.approx(395, abs=0.5)
    assert f.work_j == pytest.approx(127, abs=0.5)
    assert f.work_j / f.energy_j == pytest.approx(0.32, abs=0.005)
    # Without any twist the flight would hold one and a half somersaults.
    assert e.FLIGHT_S * e.Diver().rate_per_s == 1.5


def test_half_a_twist_off_the_same_swing_tilts_further() -> None:
    f = e.figures(e.Diver(back_twists=1.5))
    assert f.end_tilt_deg == pytest.approx(12.9, abs=0.05)
    assert f.twists == pytest.approx(4.6, abs=0.05)
    assert f.end_tilt_deg / f.tilt_deg == pytest.approx(1.7, abs=0.05)


def test_after_half_a_twist_more_the_arms_stop_it_by_turning_the_same_way_again() -> None:
    d = e.Diver()
    end = e.dive(d).out[-1]
    speed = TURN * d.rate_per_s * e.GAMMA * math.sin(end.tilt)
    # The page does not show it: the second swing as far before one and a half twists as the first ran past naught.
    start = e.coast(d, end, end.t_s + (TURN * 1.5 - 2 * end.twist) / speed)
    last = e.swing(d, start, 1)[-1]
    assert last.tilt == pytest.approx(0, abs=1e-9)
    assert last.twist / TURN == pytest.approx(1.5, abs=1e-9)


def test_a_slow_swing_back_may_lean_the_body_to_the_other_side() -> None:
    f = e.figures(e.Diver(rate_per_s=1.5, swing_s=0.3, back_twists=1.5))
    assert f.finished
    assert f.tilt_deg == pytest.approx(2.5, abs=0.05)
    assert f.end_tilt_deg == pytest.approx(-5.3, abs=0.05)
    # Backwards from there on: at the water hardly anything of the twist is left.
    assert f.twists == pytest.approx(0.03, abs=0.005)


@pytest.mark.parametrize("whole", [1.0, 2.0, 3.0])
@pytest.mark.parametrize("swing_s", [0.05, 0.1, 0.15])
def test_a_swing_back_about_a_whole_number_of_twists_takes_the_tilt_away(whole: float, swing_s: float) -> None:
    f = e.figures(e.Diver(back_twists=whole, swing_s=swing_s))
    assert f.finished
    assert f.end_tilt_deg == pytest.approx(0.0, abs=1e-6)
    assert f.twists == pytest.approx(whole, abs=1e-7)


def test_the_arms_must_be_quick() -> None:
    assert e.figures(e.Diver(swing_s=0.05)).tilt_deg == pytest.approx(8.8, abs=0.05)
    assert e.figures(e.Diver(swing_s=0.3)).tilt_deg == pytest.approx(4.7, abs=0.05)
    assert e.figures(e.Diver(swing_s=0.5)).tilt_deg == pytest.approx(1.9, abs=0.05)
    # As quick as can be: the arms' two against the body's twenty, 90 degrees against 9.
    assert e.ARMS_KG_M2 / e.ACROSS_KG_M2 * 90 == 9
    # The greatest tilt comes with the quarter twist, 0.18 s for the page's diver.
    assert math.degrees(e.dive(e.Diver(swing_s=0.1834)).out[-1].twist) == pytest.approx(90, abs=0.5)
    # The paper has 180 degrees in at least 0.25 s: 90 in 0.125.
    assert 0.25 / 2 == 0.125


def test_ten_degrees_of_tilt_make_three_twists() -> None:
    assert pytest.approx(3.3, abs=0.05) == e.GAMMA * math.sin(math.radians(10))
    assert e.GAMMA == 19


def test_the_angular_momentum_is_kept_in_space() -> None:
    """The body's own angular velocity from the angles' rates, carried back into space, gives (l, 0, 0)."""
    d = e.Diver(rate_per_s=1.3, swing_s=0.2)
    omega = TURN * d.rate_per_s
    l_all = e.ACROSS_KG_M2 * omega
    h = -e.ARMS_KG_M2 * math.radians(d.swing_deg) / d.swing_s
    for m in e.dive(d).out[::10]:
        p1, a1, b1 = e.rates(omega, h / l_all, m.tilt, m.twist)
        ct, st, cs, ss = math.cos(m.tilt), math.sin(m.tilt), math.cos(m.twist), math.sin(m.twist)
        w = (ct * cs * p1 + ss * a1, -ct * ss * p1 + cs * a1, st * p1 + b1)
        body = (e.ACROSS_KG_M2 * w[0], e.ACROSS_KG_M2 * w[1] + h, e.ALONG_KG_M2 * w[2])
        assert body == pytest.approx((l_all * ct * cs, -l_all * ct * ss, l_all * st), abs=1e-9)


@pytest.mark.parametrize("d", [e.Diver(), e.Diver(rate_per_s=1.5, swing_s=0.3), e.Diver(swing_deg=40.0)])
def test_the_arms_work_added_up_is_the_energys_rise(d: e.Diver) -> None:
    """The torque that holds the arms' even speed is ``I_d·Ω₂'``, with ``I₂·Ω₂' = L₂' = L₁·L₃·(1/I₁ − 1/I₃)``."""
    l_all = e.ACROSS_KG_M2 * TURN * d.rate_per_s
    speed = -math.radians(d.swing_deg) / d.swing_s
    moments = e.dive(d).out

    def power(m: e.Moment) -> float:
        l1, l3 = l_all * math.cos(m.tilt) * math.cos(m.twist), l_all * math.sin(m.tilt)
        turning = l1 * l3 * (1 / e.ACROSS_KG_M2 - 1 / e.ALONG_KG_M2) / e.ACROSS_KG_M2
        return e.ARMS_KG_M2 * turning * speed

    step = d.swing_s / e.SWING_STEPS
    simpson = sum(power(m) * (1 if k in (0, e.SWING_STEPS) else 4 if k % 2 else 2) for k, m in enumerate(moments))
    assert simpson * step / 3 == pytest.approx(e.figures(d).work_j, rel=1e-6)


def test_a_moment_between_the_steps_lies_between_them() -> None:
    way = e.dive(e.Diver())
    first = way.out[0].t_s
    assert e.at(way, 0.05).tilt == 0 and e.at(way, 0.05).somersault == pytest.approx(TURN * 0.05)
    assert e.at(way, first + 0.075).arms == pytest.approx(math.radians(45))
    assert e.at(way, 0.5).arms == pytest.approx(math.radians(90))
    assert e.at(way, e.FLIGHT_S).arms == pytest.approx(0, abs=1e-12)
    before, after = e.at(way, way.back[0].t_s - 1e-9), e.at(way, way.back[0].t_s + 1e-9)
    assert before.twist == pytest.approx(after.twist, abs=1e-6)


def test_the_water_may_come_first() -> None:
    late = e.figures(e.Diver(back_twists=4.0))
    assert late.back_s is None and not late.finished
    assert late.twists == pytest.approx(3.3, abs=0.05)
    assert late.end_tilt_deg == late.tilt_deg
    # So slow and so fast a somersault that the tilt is gone again when the arms arrive.
    none = e.figures(e.Diver(rate_per_s=1.5, swing_s=0.5))
    assert abs(none.tilt_deg) < 0.2 and none.back_s is None
    cut = e.figures(e.Diver(swing_s=0.3))
    assert cut.back_s is not None and not cut.finished


def test_the_flight_is_about_the_fall_from_ten_metres() -> None:
    assert math.sqrt(2 * 10 / 9.81) == pytest.approx(1.43, abs=0.005)
    assert math.sqrt(2 * 9.81 * 10) * 3.6 == pytest.approx(ENTRY_KM_H, rel=0.1)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda c: c.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_checks_values_as_the_page_writes_them() -> None:
    values = {c.key: (c.expected(), c.measured()) for c in checks.CASES}
    assert values["quarter"][0] == pytest.approx(6.86, abs=0.005)
    assert values["turns"][0] == pytest.approx(2.27, abs=0.005)
    assert values["work"][0] == pytest.approx(106.9, abs=0.05)
    assert values["cost"][0] == pytest.approx(1.477, abs=0.0005)
    assert values["double"] == (18, pytest.approx(17.0, abs=0.06))
    assert values["divers"] == (7.9, pytest.approx(7.5, abs=0.05))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"rate_per_s": 0.4}, "0.5 to 1.5 turns"),
        ({"rate_per_s": math.nan}, "0.5 to 1.5 turns"),
        ({"swing_deg": 91.0}, "10 to 90 degrees"),
        ({"swing_s": 0.0}, "0.05 to 0.5 seconds"),
        ({"back_twists": 0.0}, "half a twist to 4"),
    ],
)
def test_it_refuses_what_is_no_dive(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        e.Diver(**change)


def test_a_moment_outside_the_flight_is_refused() -> None:
    with pytest.raises(ValueError, match=r"0 to 1\.5 seconds"):
        e.at(e.dive(e.Diver()), 1.6)


def test_an_eighth_of_the_momentum_lies_along_the_body_and_the_twist_costs_little() -> None:
    f = e.figures(e.Diver())
    assert math.sin(math.radians(f.tilt_deg)) == pytest.approx(0.13, abs=0.001)
    assert e.ACROSS_KG_M2 / e.ALONG_KG_M2 == 20
    quarter = e.figures(e.Diver(swing_s=0.1834))
    assert 1.5 - quarter.somersaults == pytest.approx(0.023, abs=0.0005)
    # The hand's figures as the formulas write them.
    share = e.ARMS_KG_M2 * math.pi / 2 / 0.1834 / (e.ACROSS_KG_M2 * TURN)
    assert share == pytest.approx(0.1363, abs=5e-5) and share / 19 == pytest.approx(0.00717, abs=5e-6)
    assert math.sin(math.radians(quarter.tilt_deg)) == pytest.approx(0.1194, abs=5e-5)
    assert pytest.approx(125.7, abs=0.05) == e.ACROSS_KG_M2 * TURN
