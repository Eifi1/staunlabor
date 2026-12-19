"""The whirling string's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
three balls on pieces of 0.8 m critical at 21.6, 50.6 and 83.9 turns a minute,
``x`` = 0.416, 2.294 and 6.290, one ball at 33.4, two at 25.6 and 61.8; the
shapes as Müller's Laguerre polynomials, 0.25 : 0.58 : 1, −0.96 : −1.29 : 1,
8.20 : −5.29 : 1 and the lowest ball's 0.122; Kolodner's chain of 2.4 m at
23.2, 53.3 and 83.5, the balls 7 % and 5 % below and 0.4 % above, a hundred
balls 0.25 % below, and DLMF's bound under them; the free string's one, two,
three and from 131 turns a minute five shapes; every whirl balanced ball by
ball; the drag, k = 0.0050 kg/m and 5.0 mN at 1 m/s; the sweep up and down,
from 19.5 to 23.5, 50 to 56 and 83 to 89.5 turns a minute, 54, 28 and 26 cm,
down only at 87 and 53; the pull 1.47 and 1.54 N, 53 and 95 mW; the scan's
bounded cost, 1237 passes; the whirls that last and the one that does not, by integrating
the motion; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import whirl, whirl_figures

pytestmark = pytest.mark.unit

PAGE = whirl.Balls()
G = 9.80665


def _rpm(omega: float) -> float:
    return omega * 60 / (2 * math.pi)


def _omega(rpm: float) -> float:
    return rpm * 2 * math.pi / 60


def _laguerre(n: int, x: float) -> float:
    """``L_n(x) = Σ (n over j)·(−x)^j/j!`` (Müller's 17), by its sum."""
    return sum(math.comb(n, j) * (-x) ** j / math.factorial(j) for j in range(n + 1))


def _bessel_j0(x: float) -> float:
    """``J₀(x) = Σ (−x²/4)^k/(k!)²``, its power series."""
    return sum((-x * x / 4) ** k / math.factorial(k) ** 2 for k in range(40))


def _spans(b: whirl.Balls, step: float = 0.5) -> tuple[list[tuple[float, int]], dict[int, tuple[float, float]]]:
    """The motor turned up to 150 turns a minute and back, in steps of half a
    turn a minute: where the shape changes (0 nearly still), and each shape's
    farthest ball on the way up and the speed there."""
    rpms = [step * i for i in range(1, int(150 / step) + 1)]
    now, at, changes, peaks, last = whirl.whirls(b, 0.0)[0], 0.0, [], {}, 0
    for rpm in rpms + rpms[-2::-1] + [0.0]:
        now = whirl.follow(b, now, _omega(at), _omega(rpm))
        at = rpm
        f = whirl.figures(b, _omega(rpm), now)
        shape = f.parts if f.out else 0
        if shape != last:
            changes.append((rpm, shape))
        if shape and len(changes) <= 6 and f.largest_m > peaks.get(shape, (0.0, 0.0))[0]:
            peaks[shape] = (f.largest_m, rpm)
        last = shape
    return changes, peaks


def test_the_page_s_string_leaves_the_vertical_at_21_6_50_6_and_83_9_turns_a_minute():
    speeds = whirl.critical_speeds(PAGE)
    assert [f"{_rpm(w):.1f}" for w in speeds] == ["21.6", "50.6", "83.9"]
    assert [f"{w * w * PAGE.link_m / G:.3f}" for w in speeds] == ["0.416", "2.294", "6.290"]
    for w in speeds:
        assert abs(_laguerre(3, w * w * PAGE.link_m / G)) < 1e-12
    assert f"{_rpm(whirl.critical_speeds(whirl.Balls(count=1))[0]):.1f}" == "33.4"
    assert [f"{_rpm(w):.1f}" for w in whirl.critical_speeds(whirl.Balls(count=2))] == ["25.6", "61.8"]
    # Four times as long, half as fast.
    longer = whirl.critical_speeds(whirl.Balls(link_m=4 * PAGE.link_m / 2, count=3))
    assert longer[0] == pytest.approx(speeds[0] / math.sqrt(2), rel=1e-12)


def test_the_shapes_are_muellers_laguerre_polynomials_the_lowest_ball_hardly_moving_in_the_third():
    shapes = whirl.modes(PAGE)
    for w, q in zip(whirl.critical_speeds(PAGE), shapes, strict=True):
        x = w * w * PAGE.link_m / G
        assert q == pytest.approx([_laguerre(2, x), _laguerre(1, x), 1.0], rel=1e-9)
    assert [f"{v:.2f}" for v in shapes[0]] == ["0.25", "0.58", "1.00"]
    assert [f"{v:.2f}" for v in shapes[1]] == ["-0.96", "-1.29", "1.00"]
    assert [f"{v:.2f}" for v in shapes[2]] == ["8.20", "-5.29", "1.00"]
    assert f"{shapes[2][2] / shapes[2][0]:.3f}" == "0.122"


def test_kolodner_s_chain_lies_above_three_balls_and_a_hundred_reach_it():
    chain = whirl.chain_speeds(PAGE)
    assert [f"{_rpm(w):.1f}" for w in chain] == ["23.2", "53.3", "83.5"]
    for sigma in whirl.J0_ZEROS:
        assert abs(_bessel_j0(sigma)) < 1e-12
    ratios = [b / c for b, c in zip(whirl.critical_speeds(PAGE), chain, strict=True)]
    assert [f"{100 * (1 - r):.0f}" for r in ratios[:2]] == ["7", "5"] and f"{100 * (ratios[2] - 1):.1f}" == "0.4"
    many = whirl.Balls(link_m=3 * PAGE.link_m / 100, count=100)
    first = whirl.critical_speeds(many)[0]
    assert f"{100 * (1 - first / chain[0]):.2f}" == "0.25"
    # DLMF 18.16.10: x_{n,1} > j²/(4n + 2), the ratio tending to 1.
    for b in (PAGE, many):
        x = whirl.critical_speeds(b)[0] ** 2 * b.link_m / G
        bound = whirl.J0_ZEROS[0] ** 2 / (4 * b.count + 2)
        assert x > bound
    assert whirl.critical_speeds(many)[0] ** 2 * many.link_m / G * 402 / whirl.J0_ZEROS[0] ** 2 < 1 + 1e-5


def test_without_crank_or_air_the_free_string_has_kolodner_s_count_of_shapes_until_131_turns_a_minute():
    free = whirl.Balls(diameter_m=0.0, crank_m=0.0)
    count = {
        rpm: len(whirl.whirls(free, _omega(rpm))) - 1 for rpm in (21.0, 22.5, 50.0, 51.0, 83.5, 84.5, 130.5, 131.0)
    }
    assert count == {21.0: 0, 22.5: 1, 50.0: 1, 51.0: 2, 83.5: 2, 84.5: 3, 130.5: 3, 131.0: 5}
    assert whirl.whirls(free, 3.0)[0].rho_m == 0.0, "the straight string first"
    assert len(whirl.whirls(whirl.Balls(crank_m=0.0), 9.0)) == 1, "with air and no crank, only the straight string"


def test_a_ball_without_crank_or_air_is_the_conical_pendulum():
    one = whirl.Balls(count=1, diameter_m=0.0, crank_m=0.0)
    omega = 2 * math.sqrt(G / PAGE.link_m)
    w = whirl.whirls(one, omega)[-1]
    assert w.xs[1] == pytest.approx(PAGE.link_m * math.sqrt(15 / 16), rel=1e-12)
    assert w.depths[1] == pytest.approx(PAGE.link_m / 4, rel=1e-12)


def test_every_whirl_closes_on_the_crank_s_circle_and_balances_each_ball():
    k = whirl.drag_kg_m(PAGE)
    m = PAGE.mass_kg
    for omega in (1.0, 2.25, 5.8, 9.2, 13.0):
        for w in whirl.whirls(PAGE, omega):
            assert (w.xs[0], w.ys[0]) == (pytest.approx(PAGE.crank_m, rel=1e-9), pytest.approx(0.0, abs=1e-12))
            for i in range(1, 4):
                dx, dy, dz = w.xs[i] - w.xs[i - 1], w.ys[i] - w.ys[i - 1], w.depths[i] - w.depths[i - 1]
                assert math.sqrt(dx * dx + dy * dy + dz * dz) == pytest.approx(PAGE.link_m, rel=1e-12)
            # Newton on each ball: the pieces' pulls, gravity and the drag make m·ω² inwards.
            for i in range(1, 4):
                force = [0.0, 0.0]
                for j, sign in ((i, -1), (i + 1, 1)):
                    if j > 3:
                        continue
                    weight = G * m * (4 - j)
                    h = w.depths[j] - w.depths[j - 1]
                    force[0] += sign * weight * (w.xs[j] - w.xs[j - 1]) / h
                    force[1] += sign * weight * (w.ys[j] - w.ys[j - 1]) / h
                r = math.hypot(w.xs[i], w.ys[i])
                force[0] += k * omega * omega * r * w.ys[i]
                force[1] -= k * omega * omega * r * w.xs[i]
                assert force[0] == pytest.approx(-m * omega * omega * w.xs[i], abs=1e-9)
                assert force[1] == pytest.approx(-m * omega * omega * w.ys[i], abs=1e-9)


def test_the_air_brakes_a_ball_with_5_mn_at_a_metre_a_second():
    k = whirl.drag_kg_m(PAGE)
    assert f"{k:.4f}" == "0.0050" and f"{k * 1000:.1f}" == "5.0"
    assert f"{k / (PAGE.mass_kg * G):.2f}" == "0.01"
    assert f"{whirl.length_m(PAGE):.1f}" == "2.4"


def test_turned_up_slowly_the_string_flies_out_in_one_two_then_three_parts_and_later_on_the_way_down():
    changes, peaks = _spans(PAGE)
    assert changes == [
        (19.5, 1),
        (24.0, 0),
        (50.0, 2),
        (56.5, 0),
        (83.0, 3),
        (90.0, 0),
        (87.0, 3),
        (82.5, 0),
        (53.0, 2),
        (49.5, 0),
        (23.5, 1),
        (19.0, 0),
    ]
    assert {k: (f"{100 * r:.0f}", rpm) for k, (r, rpm) in peaks.items()} == {
        1: ("54", 22.0),
        2: ("28", 56.0),
        3: ("26", 89.5),
    }
    one = whirl.sweep(PAGE, _omega(22.0))
    assert max(range(3), key=lambda i: math.hypot(one.xs[i + 1], one.ys[i + 1])) == 2, "the lowest ball farthest"


def test_the_pull_on_the_motor_is_the_balls_weight_and_the_air_takes_53_mw_in_two_parts():
    rest = whirl_figures(PAGE, 0.0, whirl.whirls(PAGE, 0.0)[0])
    assert f"{rest.tension_n:.2f}" == "1.47" and rest.power_w == 0.0 and not rest.out
    two = whirl_figures(PAGE, _omega(56.0), whirl.sweep(PAGE, _omega(56.0)))
    assert (two.parts, f"{two.tension_n:.2f}", f"{1000 * two.power_w:.0f}") == (2, "1.54", "53")
    three = whirl_figures(PAGE, _omega(89.5), whirl.sweep(PAGE, _omega(89.5)))
    assert (three.parts, f"{1000 * three.power_w:.0f}") == (3, "95")
    assert f"{_rpm(_omega(89.5)):.1f}" == "89.5"


def test_a_speed_costs_at_most_1237_passes_up_the_string_and_a_followed_step_far_fewer(monkeypatch):
    calls = []
    real = whirl._shoot

    def counted(*args):
        calls.append(1)
        return real(*args)

    monkeypatch.setattr(whirl, "_shoot", counted)
    for omega in (0.0, 2.25, 5.8, 9.2, 15.7):
        calls.clear()
        found = whirl.whirls(PAGE, omega)
        # Each change of sign 52 halvings, each whirl found one pass more to set it out.
        assert len(calls) == 601 + len(found) * (52 + 1) <= 601 + 12 * 53
    w = whirl.sweep(PAGE, 5.0)
    calls.clear()
    whirl.follow(PAGE, w, 5.0, 5.02)
    assert len(calls) == 42 + 53


def test_the_page_s_constants_are_the_scan_described():
    assert (whirl.CELLS, whirl.HALVINGS, whirl.MOST_WHIRLS, whirl.WINDOW) == (600, 52, 12, 20)
    assert (whirl.FOLLOW_STEP, whirl.SPEED_HALVINGS, whirl.OUT_SHARE) == (0.02, 60, 0.05)
    assert 601 + 12 * 53 == 1237
    assert (whirl.LINK_M, whirl.BALL_KG, whirl.BALL_M, whirl.CRANK_M, whirl.COUNT) == (0.8, 0.05, 0.15, 0.02, 3)


# ── the motion, integrated: which whirls last ────────────────────────────────


def _accelerations(b: whirl.Balls, omega: float, t: float, pos: list[list[float]], vel: list[list[float]]):
    """The balls' accelerations on rigid pieces of string, the top on the crank,
    gravity and quadratic drag: the pieces' tensions from their tridiagonal
    system, ``e_i·(a_i − a_{i−1}) = −|v_i − v_{i−1}|²/ℓ``. Independent of the
    engine's pass up the string."""
    n, a, k, m = b.count, b.crank_m, whirl.drag_kg_m(b), b.mass_kg
    c, s = math.cos(omega * t), math.sin(omega * t)
    top = (
        [a * c, a * s, 0.0],
        [-a * omega * s, a * omega * c, 0.0],
        [-a * omega * omega * c, -a * omega * omega * s, 0.0],
    )
    points, speeds = [top[0], *pos], [top[1], *vel]
    unit, dv2 = [], []
    for i in range(1, n + 1):
        d = [points[i][j] - points[i - 1][j] for j in range(3)]
        length = math.sqrt(sum(x * x for x in d))
        unit.append([x / length for x in d])
        dv2.append(sum((speeds[i][j] - speeds[i - 1][j]) ** 2 for j in range(3)))
    own = []
    for i in range(n):
        speed = math.sqrt(sum(x * x for x in vel[i]))
        own.append([-k * speed * vel[i][j] / m - (G if j == 2 else 0.0) for j in range(3)])
    dot = lambda u, v: sum(u[j] * v[j] for j in range(3))  # noqa: E731
    lower, middle, upper, right = [0.0] * n, [0.0] * n, [0.0] * n, [0.0] * n
    for i in range(n):
        before = top[2] if i == 0 else own[i - 1]
        right[i] = -dv2[i] / b.link_m - dot(unit[i], [own[i][j] - before[j] for j in range(3)])
        middle[i] = -1 / m - (0 if i == 0 else 1 / m)
        if i:
            lower[i] = dot(unit[i], unit[i - 1]) / m
        if i < n - 1:
            upper[i] = dot(unit[i], unit[i + 1]) / m
    for i in range(1, n):
        f = lower[i] / middle[i - 1]
        middle[i] -= f * upper[i - 1]
        right[i] -= f * right[i - 1]
    pull = [0.0] * n
    for i in range(n - 1, -1, -1):
        pull[i] = (right[i] - (upper[i] * pull[i + 1] if i < n - 1 else 0.0)) / middle[i]
    out = []
    for i in range(n):
        below = [pull[i + 1] * unit[i + 1][j] for j in range(3)] if i < n - 1 else [0.0, 0.0, 0.0]
        out.append([(-pull[i] * unit[i][j] + below[j]) / m + own[i][j] for j in range(3)])
    return out


def _project(b: whirl.Balls, omega: float, t: float, pos: list[list[float]], vel: list[list[float]]) -> None:
    """Back onto the pieces' lengths, from the crank down, and no speed along a
    piece relative to its upper end: the steps' drift, which would otherwise
    grow until the string tore."""
    a = b.crank_m
    up = [a * math.cos(omega * t), a * math.sin(omega * t), 0.0]
    up_v = [-a * omega * math.sin(omega * t), a * omega * math.cos(omega * t), 0.0]
    for i in range(b.count):
        d = [pos[i][j] - up[j] for j in range(3)]
        length = math.sqrt(sum(x * x for x in d))
        unit = [x / length for x in d]
        pos[i] = [up[j] + b.link_m * unit[j] for j in range(3)]
        along = sum((vel[i][j] - up_v[j]) * unit[j] for j in range(3))
        vel[i] = [vel[i][j] - along * unit[j] for j in range(3)]
        up, up_v = pos[i], vel[i]


def _settles(b: whirl.Balls, omega: float, w: whirl.Whirl, seconds: float = 20.0, dt: float = 0.004) -> float:
    """Start in ``w`` with the lowest ball pushed 1 cm across, integrate by
    Runge–Kutta, and return how far (m) the balls are then from ``w`` in the
    frame turning with the crank."""
    n = b.count
    pos = [[w.xs[i], w.ys[i] + (0.01 if i == n else 0.0), -w.depths[i]] for i in range(1, n + 1)]
    vel = [[-omega * w.ys[i], omega * w.xs[i], 0.0] for i in range(1, n + 1)]
    _project(b, omega, 0.0, pos, vel)
    t = 0.0

    def at(dt_: float, kp: list[list[float]], kv: list[list[float]]) -> tuple[list[list[float]], list[list[float]]]:
        p = [[pos[i][j] + dt_ * kp[i][j] for j in range(3)] for i in range(n)]
        v = [[vel[i][j] + dt_ * kv[i][j] for j in range(3)] for i in range(n)]
        return p, v

    for _ in range(round(seconds / dt)):
        k1v = _accelerations(b, omega, t, pos, vel)
        p2, v2 = at(dt / 2, vel, k1v)
        k2v = _accelerations(b, omega, t + dt / 2, p2, v2)
        p3, v3 = at(dt / 2, v2, k2v)
        k3v = _accelerations(b, omega, t + dt / 2, p3, v3)
        p4, v4 = at(dt, v3, k3v)
        k4v = _accelerations(b, omega, t + dt, p4, v4)
        pos = [
            [pos[i][j] + dt / 6 * (vel[i][j] + 2 * v2[i][j] + 2 * v3[i][j] + v4[i][j]) for j in range(3)]
            for i in range(n)
        ]
        vel = [
            [vel[i][j] + dt / 6 * (k1v[i][j] + 2 * k2v[i][j] + 2 * k3v[i][j] + k4v[i][j]) for j in range(3)]
            for i in range(n)
        ]
        t += dt
        _project(b, omega, t, pos, vel)
    c, s = math.cos(omega * t), math.sin(omega * t)
    return max(
        math.hypot(pos[i][0] * c + pos[i][1] * s - w.xs[i + 1], pos[i][1] * c - pos[i][0] * s - w.ys[i + 1])
        for i in range(n)
    )


def test_near_a_critical_speed_the_large_and_the_small_whirl_last_and_the_one_between_does_not():
    small, middle, large = whirl.whirls(PAGE, 5.8)
    assert _settles(PAGE, 5.8, small) < 0.01
    assert _settles(PAGE, 5.8, large) < 0.01
    # It leaves slowly: thrice the push after 20 s, ten times after 40.
    assert _settles(PAGE, 5.8, middle, seconds=40.0) > 0.1


def test_the_whirls_the_page_follows_last_at_their_largest():
    for b, rpm in (
        (PAGE, 22.0),
        (PAGE, 89.5),
        (whirl.Balls(link_m=0.5), 72.0),
        (whirl.Balls(count=1, link_m=1.2), 30.0),
    ):
        w = whirl.sweep(b, _omega(rpm))
        assert whirl_figures(b, _omega(rpm), w).out
        assert _settles(b, _omega(rpm), w) < 0.01, (b, rpm)


def test_with_tennis_balls_the_followed_whirl_goes_on_past_where_it_lasts():
    tennis = whirl.Balls(mass_kg=0.058, diameter_m=0.067)
    w = whirl.sweep(tennis, 10.0)
    assert whirl_figures(tennis, 10.0, w).parts == 2
    assert _settles(tennis, 10.0, w) > 0.1


def test_the_engine_refuses_what_no_exhibit_can_be():
    for bad in (
        {"link_m": 0.005},
        {"link_m": 4.0},
        {"mass_kg": 0.0},
        {"diameter_m": -0.1},
        {"crank_m": 0.3},
        {"count": 0},
        {"count": 101},
        {"count": True},
        {"link_m": math.nan},
    ):
        with pytest.raises(ValueError):
            whirl.Balls(**bad)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="naught to 30 rad/s"):
        whirl.whirls(PAGE, 31.0)
    with pytest.raises(ValueError, match="naught to 30 rad/s"):
        whirl.follow(PAGE, whirl.whirls(PAGE, 0.0)[0], 0.0, -1.0)
    with pytest.raises(ValueError, match="1 to 1000 steps"):
        whirl.branches(PAGE, 10.0, 0)


def test_the_six_checks_hold():
    found = results("whirl")
    assert [r.key for r in found] == ["laguerre", "third_mode", "bound", "kolodner", "conical", "power"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, False, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("whirl")}
    assert f"{found['laguerre'].measured:.4f}" == "2.2576" and f"{_rpm(found['laguerre'].measured):.2f}" == "21.56"
    assert f"{found['laguerre'].setting['rpm']:.1f}" == "21.6"
    assert f"{found['third_mode'].expected:.4f}" == "0.1219"
    assert f"{found['third_mode'].setting['rpm']:.1f}" == "83.9"
    assert f"{found['bound'].expected:.4f}" == "2.2502" and f"{100 * found['bound'].deviation:.2f}" == "0.33"
    assert f"{2.4048**2 / 14:.5f}" == "0.41308" and f"{found['bound'].setting['rpm']:.1f}" == "21.5"
    assert f"{found['kolodner'].expected:.4f}" == "2.4305" and f"{100 * found['kolodner'].deviation:.2f}" == "0.25"
    assert f"{found['kolodner'].setting['rpm']:.1f}" == "23.2"
    assert f"{found['conical'].expected:.4f}" == "0.7746" and f"{found['conical'].setting['rpm']:.1f}" == "66.9"
    assert f"{1000 * found['power'].measured:.2f}" == "6.75" and f"{found['power'].setting['rpm']:.1f}" == "50.6"
