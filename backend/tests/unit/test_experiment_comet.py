"""The comet's tails against the physics their page states.

Every figure in the page's sentences is asserted here: Halley's 0.59 au and 54.5 km/s;
the light's share of the sun's pull, 57, 29, 5.7 and 0.6 % for grains of 1, 2, 10 and
100 µm; the ion tail's 7.8° behind at the nearest point, 4.2 to 12.3° for winds of 750 to
250 km/s; both tails' angles to the way the comet flies, two months before, at and after the
nearest point; the dust's 49 and 91 million km; the grain that leaves for good below 35 µm;
the trick's grain; Erasmus's angles; the flight itself against small steps; the refusals; and the
checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import comet_figures
from staunlabor.domain.experiments import comet_tails as engine

pytestmark = pytest.mark.unit

GM = engine.GM_AU3_D2
MKM = engine.AU_KM / 1e6


def at(day: float, **change: float | str) -> engine.CometFigures:
    return comet_figures(engine.Setup(day=day, **change))


def stepped(start: engine.State, pull: float, days: float, steps: int = 4000) -> tuple[float, ...]:
    """The same flight by Runge and Kutta's small steps."""

    def rate(s: tuple[float, ...]) -> tuple[float, ...]:
        r3 = math.hypot(s[0], s[1]) ** 3
        return s[2], s[3], -pull * s[0] / r3, -pull * s[1] / r3

    def on(s: tuple[float, ...], k: tuple[float, ...], h: float) -> tuple[float, ...]:
        return tuple(a + h * b for a, b in zip(s, k, strict=True))

    s, h = (*start.place, *start.velocity), days / steps
    for _ in range(steps):
        k1 = rate(s)
        k2 = rate(on(s, k1, h / 2))
        k3 = rate(on(s, k2, h / 2))
        k4 = rate(on(s, k3, h))
        s = tuple(a + h / 6 * (p + 2 * q + 2 * u + w) for a, p, q, u, w in zip(s, k1, k2, k3, k4, strict=True))
    return s


@pytest.mark.parametrize("comet", list(engine.COMETS))
@pytest.mark.parametrize("share", [1.0, 0.994, 0.7, 0.4256])
@pytest.mark.parametrize("days", [-60.0, 5.0, 60.0])
def test_the_flight_is_the_one_small_steps_find(comet, share, days):
    start = engine.comet_at(comet, -25.0)
    end = engine.fly(start, GM * share, days)
    assert (*end.place, *end.velocity) == pytest.approx(stepped(start, GM * share, days), rel=1e-8, abs=1e-9)


def test_a_flight_of_no_time_stays_and_one_there_and_back_comes_home():
    start = engine.comet_at("halley", 12.0)
    assert engine.fly(start, GM, 0.0) == start
    back = engine.fly(engine.fly(start, GM / 2, 47.0), GM / 2, -47.0)
    assert (*back.place, *back.velocity) == pytest.approx((*start.place, *start.velocity), rel=1e-10)


def test_halley_at_its_nearest():
    f = at(0.0)
    assert (f"{f.r_au:.2f}", f"{f.speed_km_s:.1f}") == ("0.59", "54.5")


def test_the_light_takes_the_smaller_grain_s_weight_more():
    shares = [100 * engine.light_share(um) for um in (1.0, 2.0, 10.0, 100.0)]
    assert [f"{s:.0f}" for s in shares[:2]] + [f"{s:.1f}" for s in shares[2:]] == ["57", "29", "5.7", "0.6"]
    # Ten times the size, a tenth of the share.
    assert shares[0] == pytest.approx(10 * shares[2], rel=1e-12)
    # The engine's sun in watts and in m³/s² is the one of its paths in au³/d².
    pull = GM * (engine.AU_KM * 1e3) ** 3 / engine.DAY_S**2
    assert pull == pytest.approx(engine.GM_M3_S2, rel=1e-6)


def test_the_ion_tail_hangs_a_few_degrees_behind_the_line_from_the_sun():
    assert f"{at(0.0).ion_lag_deg:.1f}" == "7.8"
    assert [f"{at(0.0, wind_km_s=w).ion_lag_deg:.1f}" for w in (750.0, 250.0)] == ["4.2", "12.3"]
    assert f"{at(60.0).ion_lag_deg:.1f}" == "3.7"


def test_the_tails_stream_behind_on_the_way_in_and_the_ion_tail_flies_ahead_on_the_way_out():
    assert [f"{at(d).ion_flight_deg:.0f}" for d in (-60.0, 0.0, 60.0)] == ["141", "98", "46"]
    assert [f"{at(d).dust_flight_deg:.0f}" for d in (-60.0, 0.0, 60.0)] == ["153", "153", "97"]
    assert [f"{at(d).dust_lag_deg:.0f}" for d in (-60.0, 0.0, 60.0)] == ["15", "63", "54"]
    # The dust's far end follows, but later: ahead of the comet's side only after two months.
    assert at(60.0).dust_flight_deg > 90 > at(70.0).dust_flight_deg
    assert f"{at(80.0).dust_flight_deg:.0f}" == "70"


def test_the_dust_tail_begins_straight_away_from_the_sun_and_hangs_back_further_out():
    now = engine.comet_at("halley", 30.0).place
    out = math.atan2(now[1], now[0])
    lags = []
    for age in (0.5, 5.0, 20.0, 60.0):
        grain = engine.grain_at("halley", 2.0, 30.0 - age, 30.0)
        lags.append(math.degrees(out - math.atan2(grain[1] - now[1], grain[0] - now[0])))
    assert 0 < lags[0] < 1
    assert lags == sorted(lags)
    assert lags[-1] == pytest.approx(at(30.0).dust_lag_deg, rel=1e-9)


def test_smaller_grains_make_the_longer_tail():
    lengths = [at(30.0, grain_um=um).dust_au * MKM for um in (1.0, 2.0, 100.0)]
    assert [f"{v:.0f}" for v in lengths] == ["91", "49", "1"]


def test_grains_below_35_micrometres_that_leave_at_the_nearest_point_never_come_back():
    q, e = engine.COMETS["halley"]
    # Energy naught: v²/2 = GM·(1 − β)/q with v² = GM·(1 + e)/q, so β = (1 − e)/2.
    largest = engine.light_share(1.0) / ((1 - e) / 2)
    assert f"{largest:.0f}" == "35"
    start = engine.comet_at("halley", 0.0)
    for um, bound in ((30.0, False), (40.0, True)):
        energy = math.hypot(*start.velocity) ** 2 / 2 - GM * (1 - engine.light_share(um)) / q
        assert (energy < 0) is bound


def test_the_trick_s_grain_is_133_million_kilometres_off_after_75_days():
    grain = engine.grain_at("halley", 1.0, -30.0, 45.0)
    assert f"{math.dist(grain, engine.comet_at('halley', 45.0).place) * MKM:.0f}" == "133"
    # Further from the sun than the comet all the way.
    for day in range(-29, 46):
        assert math.hypot(*engine.grain_at("halley", 1.0, -30.0, day)) > math.hypot(
            *engine.comet_at("halley", day).place
        )


def test_erasmus_s_ion_tail_as_far_behind_as_its_table_says():
    # Date in December 2020, wind in km/s, angle in degrees: thirteen rows of Li, Kim and Jewitt's tables 2 to 4.
    rows = [
        (1, 19, 44, 374.8, 7.7),
        (2, 14, 45, 325.9, 8.9),
        (3, 9, 59, 182.1, 15.3),
        (4, 5, 15, 99.8, 25.3),
        (5, 19, 44, 138.7, 20.9),
        (6, 14, 45, 121.1, 23.9),
        (10, 2, 0, 465.7, 7.9),
        (18, 23, 45, 91.9, 39.7),
        (20, 18, 59, 98.7, 37.3),
        (22, 3, 14, 129.0, 28.2),
        (25, 6, 59, 138.8, 24.7),
        (27, 2, 15, 194.7, 16.3),
        (29, 18, 59, 240.5, 11.9),
    ]
    for day, hour, minute, wind, angle in rows:
        since = day + (hour + minute / 60) / 24 - 12.67
        assert at(since, comet="erasmus", wind_km_s=wind).ion_lag_deg == pytest.approx(angle, rel=0.01)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"comet": "encke"}, "one of halley, erasmus"),
        ({"day": -80.1}, "at most 80"),
        ({"day": math.nan}, "at most 80"),
        ({"grain_um": 0.9}, "1 to 100 µm"),
        ({"grain_um": 101.0}, "1 to 100 µm"),
        ({"wind_km_s": 79.0}, "80 to 800"),
        ({"wind_km_s": 801.0}, "80 to 800"),
    ],
)
def test_a_setup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("comet")}
    assert list(by_key) == ["light", "inbound", "slow", "late", "nearest", "grain"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert [k for k, r in by_key.items() if r.derived] == ["nearest", "grain"]
    assert f"{by_key['light'].measured:.4f}" == "0.5742"
    assert [f"{by_key[k].measured:.1f}" for k in ("inbound", "slow", "late")] == ["20.9", "39.8", "12.0"]
    assert [f"{by_key[k].setting['day']:.1f}" for k in ("inbound", "slow", "late")] == ["-6.8", "6.3", "17.1"]
    assert f"{by_key['nearest'].measured:.2f}" == "7.76"
    assert f"{at(0.0).speed_km_s:.2f}" == "54.52"
    # Eleven days between the two angles on the way out.
    assert f"{by_key['late'].setting['day'] - by_key['slow'].setting['day']:.0f}" == "11"
    assert f"{by_key['grain'].measured:.2f}" == "0.59"
    assert f"{by_key['grain'].measured * MKM:.0f}" == "88"
