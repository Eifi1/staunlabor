"""The boost from Jupiter (``gravity_assist.py``, the page ``slingshot``): the closed form against
the path stepped by Runge-Kutta, the rule of behind and in front over every setting, every figure
the page's words state, and what the engine refuses."""

from __future__ import annotations

import math
from itertools import product

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import gravity_assist as e

START = e.Flyby()
IN_FRONT = e.Flyby(aim_mkm=-4.8)

#: Horizons, 9 July 1979, 22:29: Voyager 2 about Jupiter's centre (km, km/s) and Jupiter about the Sun's (km/s).
VOYAGER_KM = (4.398207398506050e5, 5.652342987981546e5, -8.631965527361634e4)
VOYAGER_V_KM_S = (-1.599271175083618e1, 1.238591635573062e1, -2.427304683304214e-1)
JUPITER_V_KM_S = (-8.971612038903601, -9.055335664085193, 0.2381806349935158)
#: The Sun's GM, km³/s², and Jupiter's distance from it, km, rounded.
SUN_GM = 1.327e11
SUN_KM = 7.9e8


def _flights():
    for aim, speed, angle in product((-6, -4.8, -1.92, -0.7, 0.7, 1.92, 6), (4, 7.6, 12), range(10, 171, 20)):
        yield e.Flyby(aim, speed, angle)


def _pull(state):
    x, y, vx, vy = state
    k = -e.GM_KM3_S2 / math.hypot(x, y) ** 3
    return (vx, vy, k * x, k * y)


def _rk4(state, h, slope=_pull):
    def moved(k, by):
        return tuple(s + by * d for s, d in zip(state, k, strict=True))

    k1 = slope(state)
    k2 = slope(moved(k1, h / 2))
    k3 = slope(moved(k2, h / 2))
    k4 = slope(moved(k3, h))
    return tuple(s + h / 6 * (a + 2 * b + 2 * c + d) for s, a, b, c, d in zip(state, k1, k2, k3, k4, strict=True))


def _month(flyby, days: int, sun_gm: float) -> float:
    """The speed seen from the Sun 30 days before (``days < 0``) or after, stepped from the closest
    moment. The Sun lies across Jupiter's way, on the side the probe comes from, and pulls at both."""
    near = e.at(flyby, 0.0)
    k = near.from_planet_km_s / math.hypot(near.x_mkm, near.y_mkm)
    side = -1 if flyby.aim_mkm >= 0 else 1
    state = (near.x_mkm * 1e6, near.y_mkm * 1e6, -side * k * near.y_mkm + e.PLANET_KM_S, side * k * near.x_mkm)
    state += (0.0, 0.0, e.PLANET_KM_S, 0.0)

    def slope(s):
        x, y, vx, vy, px, py, pvx, pvy = s
        near3, sun3, planet3 = (math.hypot(*d) ** 3 for d in ((x - px, y - py), (x, y + SUN_KM), (px, py + SUN_KM)))
        ax = -e.GM_KM3_S2 * (x - px) / near3 - sun_gm * x / sun3
        ay = -e.GM_KM3_S2 * (y - py) / near3 - sun_gm * (y + SUN_KM) / sun3
        return (vx, vy, ax, ay, pvx, pvy, -sun_gm * px / planet3, -sun_gm * (py + SUN_KM) / planet3)

    steps = 8000
    for _ in range(steps):
        state = _rk4(state, days * 86_400 / steps, slope)
    return math.hypot(state[2], state[3])


# ── the path ────────────────────────────────────────────────────────────────


@pytest.mark.parametrize("flyby", [START, IN_FRONT, e.Flyby(6, 12, 60), e.Flyby(-1.0, 7.6, 100)])
def test_the_closed_form_is_the_path_the_pull_makes(flyby):
    span = e.half_span_s(flyby)
    first = e.at(flyby, -span)
    near = e.at(flyby, -span + 1)
    before = (near.x_mkm - first.x_mkm) * 1e6, (near.y_mkm - first.y_mkm) * 1e6
    state = (first.x_mkm * 1e6, first.y_mkm * 1e6, *before)
    # The velocity from two places a second apart is half a second ahead: put back.
    pull = _pull(state)
    state = (state[0], state[1], state[2] - pull[2] / 2, state[3] - pull[3] / 2)
    steps = 40_000
    for i in range(1, steps + 1):
        state = _rk4(state, 2 * span / steps)
        if i % 4000 == 0:
            moment = e.at(flyby, -span + 2 * span * i / steps)
            assert (moment.x_mkm * 1e6, moment.y_mkm * 1e6) == pytest.approx(state[:2], abs=200)
            assert moment.from_planet_km_s == pytest.approx(math.hypot(*state[2:]), rel=1e-4)
            assert moment.from_sun_km_s == pytest.approx(math.hypot(state[2] + e.PLANET_KM_S, state[3]), rel=1e-4)


def test_seen_from_jupiter_the_probe_leaves_as_fast_as_it_came():
    for flyby in _flights():
        if e.figures(flyby).hits:
            continue
        for share in (0.2, 0.6, 1.0):
            t = share * e.half_span_s(flyby)
            assert e.at(flyby, t).from_planet_km_s == pytest.approx(e.at(flyby, -t).from_planet_km_s)


def test_the_closest_moment_is_at_naught_and_as_far_and_fast_as_the_figures_say():
    for flyby in _flights():
        shown = e.figures(flyby)
        if shown.hits:
            continue
        moment = e.at(flyby, 0.0)
        assert math.hypot(moment.x_mkm, moment.y_mkm) * 1e6 == pytest.approx(shown.nearest_km)
        assert moment.from_planet_km_s == pytest.approx(shown.nearest_km_s)
        behind = math.degrees(math.acos(max(-1, min(1, -moment.x_mkm / math.hypot(moment.x_mkm, moment.y_mkm)))))
        assert behind == pytest.approx(shown.behind_deg, abs=1e-4)


def test_far_away_the_speeds_seen_from_the_sun_settle_at_the_figures():
    far = e.Flyby(speed_km_s=12.0)
    shown = e.figures(far)
    a, ecc = e.half_axis_km(far), e.eccentricity(far)
    # Energy round Jupiter at 14 million km and beyond: only a few per cent over the far speed.
    assert e.at(far, -e.half_span_s(far)).from_planet_km_s == pytest.approx(12, rel=0.12)
    assert a * (ecc - 1) == pytest.approx(shown.nearest_km)


# ── behind and in front ─────────────────────────────────────────────────────


def test_the_probe_gains_exactly_if_its_closest_point_lies_behind_jupiter():
    for flyby in _flights():
        shown = e.figures(flyby)
        if shown.hits:
            continue
        assert (shown.after_km_s > shown.before_km_s) == (shown.behind_deg < 90)
        # The whole change of the arrow, seen along Jupiter's way.
        assert shown.along_km_s == pytest.approx(shown.change_km_s * math.cos(math.radians(shown.behind_deg)))
        gained = (shown.after_km_s**2 - shown.before_km_s**2) / 2
        assert shown.energy_mj_kg == pytest.approx(gained, abs=1e-9)
        assert abs(shown.after_km_s - shown.before_km_s) <= shown.change_km_s + 1e-9


def test_aimed_in_front_the_closest_point_can_still_lie_beside_jupiter():
    shown = e.figures(e.Flyby(aim_mkm=-1.92))
    assert shown.behind_deg == pytest.approx(90, abs=0.5)
    assert shown.after_km_s == pytest.approx(shown.before_km_s, abs=0.1)


# ── the page's figures ──────────────────────────────────────────────────────


def test_the_start_is_voyager_2_and_leaves_twice_as_fast():
    shown = e.figures(START)
    assert shown.before_km_s == pytest.approx(9.7, abs=0.05)
    assert shown.after_km_s == pytest.approx(19.5, abs=0.05)
    assert shown.after_km_s / shown.before_km_s == pytest.approx(2.0, abs=0.05)
    assert shown.turn_deg == pytest.approx(98, abs=0.5)
    assert shown.nearest_km == pytest.approx(722_000, abs=500)
    assert shown.nearest_km / e.RADIUS_KM == pytest.approx(10, abs=0.2)
    assert shown.nearest_km_s == pytest.approx(20.2, abs=0.05)
    assert shown.behind_deg == pytest.approx(8, abs=0.5)
    assert shown.change_km_s == pytest.approx(11.4, abs=0.05)
    assert shown.along_km_s == pytest.approx(11.3, abs=0.05)
    assert shown.energy_mj_kg == pytest.approx(144, abs=0.6)
    assert e.half_axis_km(START) == pytest.approx(2.19e6, rel=0.002)
    assert e.eccentricity(START) == pytest.approx(1.33, abs=0.005)
    # The flight shown: 16 days.
    assert 2 * e.half_span_s(START) / 86_400 == pytest.approx(16, abs=0.1)
    assert pytest.approx(12.7, abs=0.05) == e.PLANET_KM_S


def test_voyager_2_itself_flew_10_0_and_19_9_km_s_a_month_before_and_after():
    before, after = e.VOYAGER_KM_S
    assert before == pytest.approx(10.0, abs=0.05)
    assert after == pytest.approx(19.9, abs=0.05)
    # The page: on the same days the model has 9.6 and 20.2; at 30 days Jupiter still pulls.
    model = _month(START, -30, 0.0), _month(START, 30, 0.0)
    assert (f"{model[0]:.1f}", f"{model[1]:.1f}") == ("9.6", "20.2")
    assert model[1] > after > e.figures(START).after_km_s
    # What is missing is above all the Sun's pull: with it both come much closer.
    with_sun = _month(START, -30, SUN_GM), _month(START, 30, SUN_GM)
    assert abs(with_sun[0] - before) < abs(model[0] - before) / 3
    assert abs(with_sun[1] - after) < abs(model[1] - after) / 2


def test_voyager_2s_path_was_tilted_by_6_degrees_against_jupiters_way():
    (x, y, z), (vx, vy, vz) = VOYAGER_KM, VOYAGER_V_KM_S
    normal = (y * vz - z * vy, z * vx - x * vz, x * vy - y * vx)
    across = sum(a * b for a, b in zip(normal, JUPITER_V_KM_S, strict=True))
    tilt = math.degrees(math.asin(abs(across) / math.hypot(*normal) / math.hypot(*JUPITER_V_KM_S)))
    assert f"{tilt:.2f}" == "5.67" and round(tilt) == 6


def test_past_jupiter_in_front_it_leaves_with_5_1_km_s():
    shown = e.figures(IN_FRONT)
    assert shown.after_km_s == pytest.approx(5.1, abs=0.05)
    assert shown.behind_deg > 90
    slowest = min(e.figures(e.Flyby(aim_mkm=-i / 100)).after_km_s for i in range(60, 601))
    assert slowest == pytest.approx(shown.after_km_s, abs=0.005)


def test_jupiter_loses_6_in_10_to_the_21_and_a_fifth_of_a_millimetre_in_a_billion_years():
    loss = e.figures(START).planet_loss_m_s
    assert loss == pytest.approx(6.0e-21, rel=0.01)
    assert loss * 1e9 * 365.25 * 86_400 * 1000 == pytest.approx(0.2, abs=0.015)
    assert e.planet_kg() == pytest.approx(1.9e27, rel=0.002)
    # Momentum: what the tonne gains Jupiter loses.
    assert loss * e.planet_kg() == pytest.approx(e.PROBE_KG * e.figures(START).along_km_s * 1000)


def test_the_ball_and_the_train_are_the_same_sum():
    # NASA's picture: 30 thrown against a train at 50; 80 to the driver both ways, 130 to the platform.
    ball, train = 30, 50
    assert (ball + train, ball + train + train) == (80, 130)
    assert ball + 2 * train == 130


# ── the clouds, the bounds, the checks ──────────────────────────────────────


def test_a_probe_aimed_too_close_ends_at_the_clouds():
    for aim in (-0.5, 0.0, 0.3, 0.5):
        flyby = e.Flyby(aim_mkm=aim)
        shown = e.figures(flyby)
        hit = e.hit_s(flyby)
        assert shown.hits
        assert shown.after_km_s is None
        assert hit is not None
        assert hit < 0
        last = e.at(flyby, e.half_span_s(flyby))
        assert math.hypot(last.x_mkm, last.y_mkm) * 1e6 == pytest.approx(e.RADIUS_KM)
        assert last.from_planet_km_s == pytest.approx(shown.nearest_km_s)
        assert last.from_planet_km_s == pytest.approx(60, abs=0.1)
    assert e.hit_s(START) is None
    # At the start's speed the clouds begin 565 000 km beside the centre.
    assert e.figures(e.Flyby(aim_mkm=0.56)).hits
    assert not e.figures(e.Flyby(aim_mkm=0.57)).hits


def test_it_refuses_what_is_out_of_bounds():
    with pytest.raises(ValueError, match="6 million km"):
        e.Flyby(aim_mkm=6.1)
    with pytest.raises(ValueError, match="4 to 12 km/s"):
        e.Flyby(speed_km_s=3.9)
    with pytest.raises(ValueError, match="10 to 170"):
        e.Flyby(angle_deg=math.nan)
    with pytest.raises(ValueError, match="flight shown"):
        e.at(START, 2 * e.half_span_s(START))


def test_the_checks_hold():
    results = {r.key: r for r in checks.results("slingshot")}
    assert list(results) == ["closest", "turn", "before", "after", "in_front", "loss"]
    for result in results.values():
        assert result.deviation <= result.tolerance, result.key
    assert results["before"].deviation == pytest.approx(0.037, abs=0.002)
    assert results["after"].deviation == pytest.approx(0.020, abs=0.0005)
    # The words of the checks.
    assert (f"{results['before'].measured:.2f}", f"{results['after'].measured:.2f}") == ("9.59", "19.53")
    assert results["loss"].deviation == pytest.approx(0.054, abs=0.003)
