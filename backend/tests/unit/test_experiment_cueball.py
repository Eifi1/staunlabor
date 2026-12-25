"""The shot that brings the ball back: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the page's shot, struck
0.4 of the radius low at 3 m/s, arriving after 60 cm at 2.58 m/s with 1.95 of its
3 m/s of backspin and coming to rest 139 cm behind the hit; the same stroke at
1.5 m/s, which runs on 19 cm; the farthest way, 143 cm, and 36 cm at half the
speed; the ball struck at its middle, 65 cm ahead; five sevenths and two sevenths;
the hit's thousandths; what friction between the balls would take; the closed
forms against small steps of the equations of motion; and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import cue_ball as c
from staunlabor.domain.experiments import cueball_figures

pytestmark = pytest.mark.unit

PAGE = c.Shot()


def shot(**changes: float) -> c.Shot:
    return replace(PAGE, **changes)


def test_the_page_s_shot_comes_back_139_cm():
    assert (PAGE.height, PAGE.speed_m_s, PAGE.way_m, PAGE.friction, PAGE.restitution) == (-0.4, 3.0, 0.6, 0.2, 0.95)
    f = cueball_figures(PAGE)
    assert f.outcome == "back" and not f.cushion
    assert f"{100 * f.rest_m:.0f}" == "-139"
    # Behind the place it was struck from, too: the way was 60 cm.
    assert -f.rest_m > PAGE.way_m
    assert f"{f.spin_m_s:.2f}" == "-3.00"
    assert f"{f.hit_speed_m_s:.2f}" == "2.58" and f"{f.hit_spin_m_s:.2f}" == "-1.95"
    assert f"{f.after_speed_m_s:.2f}" == "0.06" and f"{f.target_speed_m_s:.2f}" == "2.51"
    assert f"{f.roll_speed_m_s:.2f}" == "-0.51"
    assert f.spin_m_s and f.hit_spin_m_s
    # A good third of the backspin is gone by the hit, a seventh of the speed.
    assert f"{100 * (1 - f.hit_spin_m_s / f.spin_m_s):.0f}" == "35"
    assert f"{100 * (1 - f.hit_speed_m_s / 3):.0f}" == "14"
    assert f"{f.hit_s:.2f}" == "0.22"


def test_the_same_low_stroke_at_half_the_speed_runs_on():
    f = cueball_figures(shot(speed_m_s=1.5))
    assert f.outcome == "ahead" and f"{100 * f.rest_m:.0f}" == "19"
    # It has long been rolling when it arrives.
    assert f"{100 * f.roll_from_m:.0f}" == "47" and f.hit_spin_m_s == f.hit_speed_m_s
    near = cueball_figures(shot(speed_m_s=1.5, way_m=0.3))
    assert near.outcome == "back" and f"{100 * near.rest_m:.0f}" == "-3"


def test_the_way_back_hangs_on_the_assumed_rolling_resistance(monkeypatch: pytest.MonkeyPatch):
    # The ends of Alciatore's range, 0.005 to 0.015; the page assumes its middle.
    assert c.ROLLING == 0.01
    monkeypatch.setattr(c, "ROLLING", 0.015)
    assert f"{100 * cueball_figures(PAGE).rest_m:.0f}" == "-95"
    assert f"{100 * cueball_figures(shot(speed_m_s=1.5)).rest_m:.0f}" == "13"
    monkeypatch.setattr(c, "ROLLING", 0.005)
    # Behind its start in either case, here as far as the cushion.
    assert cueball_figures(PAGE).cushion
    assert f"{100 * cueball_figures(shot(speed_m_s=1.5)).rest_m:.0f}" == "39"


def test_the_farthest_way_is_143_cm_and_grows_with_the_speed_s_square():
    far = cueball_figures(PAGE).turn_m
    assert far and f"{100 * far:.0f}" == "143"
    half = c.turn_m(shot(speed_m_s=1.5))
    assert half and f"{100 * half:.0f}" == "36" and far == pytest.approx(4 * half, rel=1e-12)
    for e, height, speed in itertools.product((0.8, 0.95, 1.0), (-0.5, -0.4, -0.2), (1.5, 2.0, 3.0)):
        base = shot(restitution=e, height=height, speed_m_s=speed)
        limit = c.turn_m(base)
        if limit is None or not 0.06 < limit < 1.45:
            continue
        before, after = (cueball_figures(replace(base, way_m=limit * k)) for k in (0.99, 1.01))
        assert before.roll_speed_m_s and after.roll_speed_m_s
        assert before.roll_speed_m_s < 0 < after.roll_speed_m_s
    # Struck at the middle or above, or so little below that the hit's rest of speed wins: never.
    assert c.turn_m(shot(height=0.0)) is None and c.turn_m(shot(height=0.4)) is None
    assert c.turn_m(shot(height=-0.05, restitution=0.8)) is None


def test_struck_at_its_middle_or_above_it_runs_on():
    middle = cueball_figures(shot(height=0.0))
    assert middle.outcome == "ahead" and f"{100 * middle.rest_m:.0f}" == "65"
    assert middle.spin_m_s == 0 and middle.turn_m is None
    assert f"{100 * middle.roll_from_m:.0f}" == "112"
    high = cueball_figures(shot(height=0.4))
    assert high.spin_m_s == pytest.approx(3.0, rel=1e-15) and high.roll_from_m == pytest.approx(0, abs=1e-12)
    assert high.outcome == "ahead" and high.cushion
    # Seven fifths of the radius above the cloth.
    assert pytest.approx(7 / 5) == 1 + 1 / c.SPIN


def test_rolling_begins_at_five_sevenths_of_the_speed_and_two_of_the_spin():
    for height in (-0.5, -0.4, 0.0, 0.2, 0.5):
        legs, met = c.way(c.Place(0.0, 3.0, 7.5 * height, 0.0), 0.0, 0.2, (-9.0, 60.0))
        assert not met and legs[0].sliding and not legs[1].sliding
        assert legs[1].v_m_s == pytest.approx(5 / 7 * 3 + 2 / 7 * 7.5 * height, rel=1e-12)
        slid = c.place(legs, legs[0].lasts_s - 1e-12)
        assert slid.v_m_s == pytest.approx(slid.w_m_s, abs=1e-9)
        assert legs[1].x_m == pytest.approx(c.roll_from_m(shot(height=height)), rel=1e-12)


def test_the_hit_hands_on_nearly_all_the_speed_and_no_spin():
    k = c.course(PAGE)
    assert k.hit_s
    before, after = c.place(k.before, k.hit_s), c.place(k.after, k.hit_s)
    target = c.place(k.target, k.hit_s)
    assert after.v_m_s == pytest.approx(0.025 * before.v_m_s, rel=1e-12)
    assert after.w_m_s == before.w_m_s and after.turned == before.turned
    # Momentum, and the restitution: how fast they part over how fast they met.
    assert after.v_m_s + target.v_m_s == pytest.approx(before.v_m_s, rel=1e-12)
    assert (target.v_m_s - after.v_m_s) / before.v_m_s == pytest.approx(0.95, rel=1e-12)
    assert target.w_m_s == 0 and target.x_m == pytest.approx(2 * c.RADIUS_M)


def test_the_friction_between_the_balls_would_take_some_8_percent_of_the_spin():
    """TP B.8 (from TP A.27): ``Δω = 5·v/(2·R)·μ``, ``μ = 9.951·10⁻³ + 0.108·e^(−1.088·v_rel)``."""
    f = cueball_figures(PAGE)
    assert f.hit_speed_m_s and f.hit_spin_m_s
    mu = 9.951e-3 + 0.108 * math.exp(-1.088 * abs(f.hit_spin_m_s))
    assert mu < 1 / 7
    assert f"{100 * 2.5 * f.hit_speed_m_s * mu / abs(f.hit_spin_m_s):.0f}" == "8"


@pytest.mark.parametrize(
    "s",
    [PAGE, shot(speed_m_s=1.5), shot(height=0.5), shot(height=0.0, friction=0.4), shot(way_m=1.5, restitution=0.8)],
)
def test_the_closed_forms_are_the_equations_of_motion_stepped(s: c.Shot):
    k = c.course(s)
    assert k.hit_s
    dt = 1e-5
    x, v, w, turned = -s.way_m, s.speed_m_s, 2.5 * s.height * s.speed_m_s, 0.0
    hit = False
    for n in range(int(1.5 / dt)):
        slip = v - w
        rolls = abs(slip) < 7 * s.friction * c.G * dt
        dv = -math.copysign(0.01, v) * c.G if rolls else -math.copysign(s.friction, slip) * c.G
        v, w = v + dv * dt, w + (dv if rolls else -2.5 * dv) * dt
        x, turned = x + v * dt, turned + w * dt / 0.028575
        if not hit and x >= 0:
            v, hit = (1 - s.restitution) / 2 * v, True
        if n % 10_000 == 0:
            t = (n + 1) * dt
            at = c.place(k.before if t < k.hit_s else k.after, t)
            if t >= k.hit_s and t >= c.end_s(k.after):
                break
            assert at.x_m == pytest.approx(x, abs=5e-4)
            assert at.v_m_s == pytest.approx(v, abs=5e-3) and at.w_m_s == pytest.approx(w, abs=5e-3)
            assert at.turned == pytest.approx(turned, abs=0.05)


def test_the_cue_ball_never_runs_into_the_object_ball_again():
    speeds, ways = (0.5, 1.5, 3.0, 5.0), (0.05, 0.6, 1.5)
    for h, v, d, e in itertools.product((-0.5, 0.0, 0.5), speeds, ways, (0.8, 0.95, 1.0)):
        k = c.course(c.Shot(h, v, d, 0.2, e))
        if k.hit_s is None or not k.after:
            continue
        gone = c.end_s(k.target) if k.target_cushion else math.inf
        over = max(c.end_s(k.after), c.end_s(k.target))
        for i in range(60):
            t = k.hit_s + (over - k.hit_s) * i / 59
            if t < gone:
                assert c.place(k.target, t).x_m - c.place(k.after, t).x_m >= 2 * c.RADIUS_M - 1e-9


def test_too_soft_it_never_arrives_and_too_strong_it_meets_a_cushion():
    soft = cueball_figures(shot(speed_m_s=0.5, height=-0.5, way_m=1.5))
    assert soft.outcome == "short" and soft.hit_s is None and soft.hit_speed_m_s is None
    assert soft.rest_m == pytest.approx(-1.2818, abs=1e-4)
    strong = cueball_figures(shot(speed_m_s=5.0, height=-0.5, way_m=0.05))
    assert strong.outcome == "back" and strong.cushion and strong.rest_m == pytest.approx(-c.BACK_M, rel=1e-12)
    # The table: nine feet, 100 in between the cushions, and the ball stands clear of both.
    assert pytest.approx(100 * 0.0254) == c.TABLE_M and pytest.approx(2.25 * 0.0254 / 2) == c.RADIUS_M
    assert c.OBJECT_M - 2 * c.RADIUS_M - c.WAYS_M[1] > c.RADIUS_M


def test_perfect_balls_without_spin_stop_dead():
    f = cueball_figures(shot(height=0.0, restitution=1.0, way_m=0.05))
    assert f.outcome == "stop" and f.after_speed_m_s == 0
    # Nowhere near a spin at the hit: the 5 cm of cloth have given it a little.
    assert f.hit_spin_m_s and 0 < f.hit_spin_m_s < 0.1


def test_the_engine_refuses_what_the_page_does_not_offer():
    for change, words in (
        ({"height": -0.6}, r"height, in radii, is -0\.5 to 0\.5"),
        ({"speed_m_s": 6.0}, r"speed, m/s, is 0\.5 to 5"),
        ({"way_m": 0.0}, r"object ball, m, is 0\.05 to 1\.5"),
        ({"friction": 0.1}, r"friction is 0\.15 to 0\.4"),
        ({"restitution": 1.1}, r"restitution is 0\.8 to 1"),
        ({"height": math.nan}, "height"),
    ):
        with pytest.raises(ValueError, match=words):
            shot(**change)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("cueball")}
    assert list(found) == ["top", "arrives", "keeps", "skid", "stun", "draw"]
    assert all(r.deviation <= r.tolerance and not r.derived for r in found.values())
    said = {"top": "2.000", "arrives": "-1.945", "keeps": "0.103", "skid": "1.873", "stun": "1.468", "draw": "-1.654"}
    assert {k: f"{r.expected:.3f}" for k, r in found.items()} == said


def test_the_sums_by_hand_in_the_checks_words_come_out():
    left = math.sqrt(9 - 2 * 0.2 * 9.80665 * 0.6)
    rim = -3 + 2.5 * (3 - left)
    assert f"{left:.3f}" == "2.578" and f"{rim:.3f}" == "-1.945" and f"{0.04 * left:.3f}" == "0.103"
    assert f"{49 * 0.2 * 9.80665:.3f}" == "96.105" and f"{180 / 96.105:.3f}" == "1.873"
    slid, rolled = 2 * rim**2 / 96.105, (2 / 7 * rim) ** 2 / 0.19613
    assert f"{abs(2 / 7 * rim):.4f}" == "0.5558"
    assert (f"{slid:.3f}", f"{rolled:.3f}", f"{slid + rolled:.3f}") == ("0.079", "1.575", "1.654")
