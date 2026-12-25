"""The quarter car's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the large saloon's 300 and 30 kg, 20,000 and 160,000 N/m and
1500 N·s/m; its beats of 1.2 and 12.3 Hz, 0.8 s for one bounce; without a damper 3.0 cm up and down after ten seconds,
no heat at all, the wheel 4.3 of 10 s off the road; with a good one calm after 0.7 s, a worn one 3.1 s, 245 J of heat;
the jolt over that bump, which the damper makes harder, 4.5, 9.1 and 12.8 m/s², and softer, 7.0 instead of 8.2, at
10 km/h on the stiffest spring; the stiffer spring that bounces as long; on a rough
road the least shaking at 0.20, the least change of load at 0.42, and what the four dampers cost against both. Beside
them: the two closed forms against their own integrals over the frequency, the undamped drive's energy, a wheel that
never pulls on the road, the drive's step, the refusals and the checks.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import car_suspension as engine
from staunlabor.domain.experiments import shockabsorber_figures
from staunlabor.domain.experiments.constants import G

pytestmark = pytest.mark.unit

GOOD, WORN, HARD = 1_500.0, 375.0, 5_000.0


def _driven(**setting: float) -> tuple[engine.RideFigures, tuple[engine.Moment, ...]]:
    ride = engine.Ride(**setting)
    moments = engine.drive(ride)
    return shockabsorber_figures(ride, moments), moments


def _late(moments: tuple[engine.Moment, ...]) -> float:
    """How far the body still goes from its rest in the last second and a half."""
    return max(abs(m.body) for m in moments if m.t > 8.5)


def test_the_page_starts_without_a_damper_and_the_body_still_bounces_3_cm_after_ten_seconds():
    page = engine.Ride()
    assert (page.damper_nsm, page.spring_nm, page.height_m, page.speed_kmh) == (0.0, 20_000.0, 0.05, 30.0)
    assert (engine.BODY_KG, engine.WHEEL_KG, engine.TYRE_NM) == (300.0, 30.0, 160_000.0)
    f, moments = _driven()
    assert f.ratio == 0 and f.calm_s is None and f.heat_j == 0
    assert f.shake is None and f.tyre_load is None
    assert f"{100 * _late(moments):.1f}" == "3.0"
    assert f"{f.body_hz:.1f}" == "1.2" and f"{f.wheel_hz:.1f}" == "12.3"
    assert f"{1 / f.body_hz:.1f}" == "0.8"
    # The wheel hops on and on: a tyre here has no damping of its own.
    assert f"{f.air_s:.1f}" == "4.3"


def test_a_good_damper_calms_the_body_in_0_7_s_a_worn_one_in_3_1():
    good, _ = _driven(damper_nsm=GOOD)
    worn, _ = _driven(damper_nsm=WORN)
    hard, _ = _driven(damper_nsm=HARD)
    assert WORN == GOOD / 4
    assert good.calm_s is not None and worn.calm_s is not None and hard.calm_s is not None
    assert f"{good.calm_s:.1f}" == "0.7" and f"{worn.calm_s:.1f}" == "3.1" and f"{hard.calm_s:.2f}" in ("0.25", "0.26")
    assert f"{good.heat_j:.0f}" == "245"
    assert f"{good.ratio:.2f}" == "0.32" and f"{worn.ratio:.2f}" == "0.08" and f"{hard.ratio:.2f}" == "1.08"


def test_over_the_bump_from_the_start_the_damper_makes_the_jolt_harder_not_softer():
    pushes = [_driven(damper_nsm=c)[0].push_ms2 for c in (0.0, WORN, GOOD, HARD)]
    assert [f"{p:.1f}" for p in pushes] == ["4.5", "5.1", "9.1", "12.8"]
    assert pushes == sorted(pushes)


def test_driven_slowly_on_the_stiffest_spring_the_good_damper_makes_the_jolt_softer():
    stiffest = engine.SPRINGS_NM[1]
    pushes = [_driven(damper_nsm=c, speed_kmh=10.0, spring_nm=stiffest)[0].push_ms2 for c in (0.0, GOOD)]
    assert [f"{p:.1f}" for p in pushes] == ["8.2", "7.0"]


def test_a_stiffer_spring_bounces_faster_and_just_as_long():
    f, moments = _driven(spring_nm=40_000.0)
    assert f.calm_s is None and f"{f.body_hz:.1f}" == "1.6"
    assert f"{100 * _late(moments):.1f}" == "3.3"


@pytest.mark.parametrize("spring", engine.SPRINGS_NM)
@pytest.mark.parametrize("height", engine.HEIGHTS_M)
@pytest.mark.parametrize("speed", engine.SPEEDS_KMH)
def test_without_a_damper_no_setting_comes_to_rest_and_with_a_good_one_every_setting_does(spring, height, speed):
    setting = {"spring_nm": spring, "height_m": height, "speed_kmh": speed}
    assert _driven(**setting)[0].calm_s is None
    good = _driven(damper_nsm=GOOD, **setting)[0].calm_s
    assert good is not None and 0 < good < 2.1


def test_the_undamped_drive_keeps_what_the_bump_gave_it():
    """Energy after the bump: both masses' motion, spring and tyre, the weight measured from rest; also through the
    hops. The spring's share is counted from its unloaded length, the tyre's from its own."""
    ride = engine.Ride()
    moments = engine.drive(ride)
    k, kt, ms, mu = ride.spring_nm, engine.TYRE_NM, engine.BODY_KG, engine.WHEEL_KG

    def energy(i: int) -> float:
        a, b, m = moments[i - 1], moments[i + 1], moments[i]
        gap = b.t - a.t
        up, wheel_up = (b.body - a.body) / gap, (b.wheel - a.wheel) / gap
        spring = ms * G / k - (m.body - m.wheel)
        tyre = m.load / kt
        weight = ms * G * m.body + mu * G * m.wheel
        return ms * up**2 / 2 + mu * wheel_up**2 / 2 + k * spring**2 / 2 + kt * tyre**2 / 2 + weight

    # Speeds read off places 5 ms apart: good to a few per cent of the wheel's share, so means over a second are held.
    means = [sum(energy(i) for i in range(s * 200 + 1, s * 200 + 201)) / 200 for s in range(1, 9)]
    rest = (ms * G) ** 2 / (2 * k) + ((ms + mu) * G) ** 2 / (2 * kt)
    assert means[0] - rest > 100
    assert all(m - rest == pytest.approx(means[0] - rest, rel=0.03) for m in means)


def test_the_tyre_never_pulls_and_a_wheel_in_the_air_stays_above_the_road():
    for c in (0.0, GOOD, HARD):
        _, moments = _driven(damper_nsm=c, height_m=0.08, speed_kmh=50.0)
        assert all(m.load >= 0 for m in moments)
        sag = (engine.BODY_KG + engine.WHEEL_KG) * G / engine.TYRE_NM
        aloft = [m for m in moments if m.load == 0]
        assert aloft and all(m.wheel - m.road >= sag - 1e-12 for m in aloft)


def test_the_heat_is_the_dampers_force_times_its_speed_summed():
    _, moments = _driven(damper_nsm=GOOD, speed_kmh=10.0)
    ride = engine.Ride(damper_nsm=GOOD, speed_kmh=10.0)
    gap = engine.KEEP * engine.STEP_S
    summed = 0.0
    for a, b in itertools.pairwise(moments):
        apart = ((b.body - b.wheel) - (a.body - a.wheel)) / gap
        summed += ride.damper_nsm * apart**2 * gap
    assert moments[-1].heat == pytest.approx(summed, rel=2e-3)
    assert all(b.heat >= a.heat for a, b in itertools.pairwise(moments))


def test_the_drive_does_not_hang_on_its_step(monkeypatch):
    coarse = engine.drive(engine.Ride(damper_nsm=GOOD))
    monkeypatch.setattr(engine, "STEP_S", engine.STEP_S / 5)
    monkeypatch.setattr(engine, "KEEP", engine.KEEP * 5)
    fine = engine.drive(engine.Ride(damper_nsm=GOOD))
    assert len(fine) == len(coarse)
    assert max(abs(a.body - b.body) for a, b in zip(coarse, fine, strict=True)) < 2e-6


def _rough(c: float, k: float) -> tuple[float, float]:
    """The mean squares of the body's acceleration and the tyre's load on a road of white steepness, by the midpoint
    rule over the frequency on a logarithmic grid, from the model's two equations solved for each frequency."""
    ms, mu, kt = engine.BODY_KG, engine.WHEEL_KG, engine.TYRE_NM
    shake = load = 0.0
    n, low, high = 40_000, math.log(1e-3), math.log(1e6)
    for i in range(n):
        w = math.exp(low + (i + 0.5) * (high - low) / n)
        s = 1j * w
        strut = c * s + k
        # Road r = 1/s: a steepness of one.
        r = 1 / s
        wheel = kt * r / (mu * s * s + strut + kt - strut * strut / (ms * s * s + strut))
        body = strut * wheel / (ms * s * s + strut)
        dw = w * (high - low) / n
        shake += abs(s * s * body) ** 2 * dw
        load += abs(kt * (r - wheel)) ** 2 * dw
    return shake, load


@pytest.mark.parametrize("k", [15_000.0, 20_000.0, 40_000.0])
def test_the_closed_forms_of_the_rough_road_are_their_integrals(k):
    ride = engine.Ride(damper_nsm=GOOD, spring_nm=k)
    here, there = _rough(GOOD, k), _rough(HARD, k)
    assert engine.shake(ride, HARD) / engine.shake(ride, GOOD) == pytest.approx(math.sqrt(there[0] / here[0]), rel=1e-4)
    assert engine.tyre_load(ride, HARD) / engine.tyre_load(ride, GOOD) == pytest.approx(
        math.sqrt(there[1] / here[1]), rel=1e-4
    )


def test_comfort_is_best_at_a_ratio_of_0_20_and_grip_at_0_42():
    ride = engine.Ride()
    comfort, grip = engine.comfort_nsm(ride), engine.grip_nsm(ride)
    assert f"{comfort:.0f}" == "908" and f"{grip:.0f}" == "1924"
    assert f"{engine.ratio(engine.Ride(damper_nsm=comfort)):.2f}" == "0.20"
    assert f"{engine.ratio(engine.Ride(damper_nsm=grip)):.2f}" == "0.42"
    for f, best in ((engine.shake, comfort), (engine.tyre_load, grip)):
        assert f(ride, best) == 1
        assert f(ride, 0.95 * best) > 1 < f(ride, 1.05 * best)


def test_what_the_worn_the_good_and_the_very_hard_damper_cost_on_a_rough_road():
    more = {c: _driven(damper_nsm=c)[0] for c in (WORN, GOOD, HARD)}
    said = {c: (f"{f.shake - 1:.0%}", f"{f.tyre_load - 1:.0%}") for c, f in more.items()}  # type: ignore[operator]
    assert said == {WORN: ("19%", "63%"), GOOD: ("6%", "2%"), HARD: ("69%", "22%")}


def test_at_a_slow_10_km_h_the_wheel_stays_on_the_road_even_without_a_damper():
    f, _ = _driven(speed_kmh=10.0)
    assert f.air_s == 0 and f"{100 * f.highest_m:.1f}" == "6.2"


@pytest.mark.parametrize(
    ("setting", "says"),
    [
        ({"damper_nsm": -1.0}, "damper"),
        ({"damper_nsm": math.nan}, "damper"),
        ({"spring_nm": 14_000.0}, "spring"),
        ({"height_m": 0.0}, "bump"),
        ({"speed_kmh": 51.0}, "speed"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(setting, says):
    with pytest.raises(ValueError, match=says):
        engine.Ride(**setting)


def test_the_checks_hold_and_have_the_values_their_words_say():
    held = {r.key: r for r in results("shockabsorber")}
    assert all(r.deviation <= r.tolerance for r in held.values())
    said = {"body": "1.225", "ratio": "0.325", "wheel": "12.33", "comfort": "908", "grip": "1924", "after": "9.19"}
    digits = {"body": 3, "ratio": 3, "wheel": 2, "comfort": 0, "grip": 0, "after": 2}
    assert {k: f"{r.measured:.{digits[k]}f}" for k, r in held.items()} == said
