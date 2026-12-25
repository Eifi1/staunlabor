"""The V behind the ship's engine against the physics its page states.

Every figure in the page's words is asserted here: the 39 degrees whatever the speed, 71 m of width 100 m behind; the
waves of 24 and 16 cm behind the duck, 36 and 24 m behind the tanker, 144 m behind the speedboat; the same picture
for duck and tanker; the strongest waves 17.6 degrees beside the way, 6.1 for the speedboat; no V while the waves
that draw its edge are missing; and Rabaud and Moisy's measurements.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import kelvin_wake as e

pytestmark = pytest.mark.unit

DUCK = e.Setup()
TANKER = e.Setup("tanker", 27.0)
BOAT = e.Setup("speedboat", 54.0)


def test_the_page_starts_with_the_duck_and_every_craft_at_its_usual_speed():
    assert e.Setup("duck", 2.2, 90.0) == DUCK
    assert {name: c.usual_kmh for name, c in e.CRAFTS.items()} == {"duck": 2.2, "tanker": 27.0, "speedboat": 54.0}
    assert {name: c.size_m for name, c in e.CRAFTS.items()} == {"duck": 0.15, "tanker": 23.0, "speedboat": 5.0}


def test_no_wave_lies_further_out_than_19_47_degrees_whatever_the_speed():
    rays = [e.ray_deg(i / 100) for i in range(9000)]
    assert max(rays) == pytest.approx(math.degrees(math.asin(1 / 3)), abs=1e-6)
    assert f"{rays.index(max(rays)) / 100:.0f}" == "35"
    assert f"{e.edge_wave_deg():.1f}" == "35.3"
    assert e.ray_deg(0) == 0.0 and e.ray_deg(89.99) < 0.01
    edges = {
        e.figures(e.Setup(name, v)).edge_deg for name, c in e.CRAFTS.items() for v in (c.slowest_kmh, c.fastest_kmh)
    }
    assert len(edges) == 1
    assert f"{2 * edges.pop():.0f}" == "39"


def test_the_construction_half_the_way_puts_every_wave_on_a_circle_a_quarter_of_the_way_wide():
    """The ship went 1; the wave's energy went cos θ/2 at the angle θ: on the circle round 3/4 with the radius 1/4."""
    for deg in range(0, 90, 5):
        a = math.radians(deg)
        x, y = 1 - math.cos(a) ** 2 / 2, math.cos(a) * math.sin(a) / 2
        assert math.hypot(x - 0.75, y) == pytest.approx(0.25, abs=1e-12)
        assert math.degrees(math.atan2(y, x)) == pytest.approx(e.ray_deg(deg), abs=1e-9)
    assert pytest.approx(1 / 3) == 0.25 / 0.75


def test_a_wave_that_keeps_up_is_shorter_the_more_it_runs_aside():
    """``v·cos θ = √(g/k)``: 36 m straight behind the tanker, two thirds of it at the edge."""
    v = 7.5
    for deg in (0.0, e.edge_wave_deg(), 60.0):
        k = e.G / (v * math.cos(math.radians(deg))) ** 2
        assert 2 * math.pi / k == pytest.approx(e.wavelength_m(27.0) * math.cos(math.radians(deg)) ** 2, rel=1e-12)
    f = e.figures(TANKER)
    assert (f"{f.behind_m:.0f}", f"{f.edge_wave_m:.0f}", f"{f.deep_m:.0f}") == ("36", "24", "18")
    d = e.figures(DUCK)
    assert (f"{100 * d.behind_m:.0f}", f"{100 * d.edge_wave_m:.0f}", f"{100 * d.deep_m:.0f}") == ("24", "16", "12")
    b = e.figures(BOAT)
    assert (f"{b.behind_m:.0f}", f"{b.deep_m:.0f}") == ("144", "72")
    # At the V's edge the crests stand at 55 degrees to the way.
    assert f"{90 - e.edge_wave_deg():.0f}" == "55"


def test_the_v_is_71_m_wide_100_m_behind():
    f = e.figures(TANKER)
    assert f"{100 * f.width_m / f.back_m:.0f}" == "71"
    assert f.width_m / f.back_m == pytest.approx(1 / math.sqrt(2), rel=1e-12)


def test_duck_and_tanker_draw_the_same_picture_in_their_own_measure():
    d, t = e.figures(DUCK), e.figures(TANKER)
    assert f"{d.froude:.2f}" == "0.50" and f"{t.froude:.2f}" == "0.50"
    assert f"{d.strongest_deg:.1f}" == "17.6" and f"{t.strongest_deg:.1f}" == "17.6"
    apart = [
        abs(e.level(DUCK, x * d.behind_m, y * d.behind_m) - e.level(TANKER, x * t.behind_m, y * t.behind_m))
        for x in (1.0, 2.5, 4.0, 5.5)
        for y in (0.0, 0.3, 0.8, 1.4)
    ]
    assert max(apart) < 0.01


def test_the_fast_boat_s_strongest_waves_run_at_6_degrees_its_edge_stays():
    f = e.figures(BOAT)
    assert (f"{f.strongest_deg:.1f}", f"{2 * f.strongest_deg:.0f}", f"{f.froude:.1f}") == ("6.1", "12", "2.1")
    assert f.edge_deg == e.figures(DUCK).edge_deg
    # Faster is narrower, from 30 km/h on.
    found = [e.figures(e.Setup("speedboat", v)).strongest_deg for v in (20.0, 30.0, 40.0, 60.0)]
    assert found == sorted(found, reverse=True)
    # At the edge there are waves still, but weak ones; the duck's are strong.
    strengths = e.fan("speedboat", 54.0)
    assert 0.05 < strengths[39] < 0.2 < 0.7 < e.fan("duck", 2.2)[39]


def test_the_three_sentences_on_the_strongest_waves_hold_at_the_sliders_ends():
    """The page says "close to the edge" from 15 degrees on, "nearly as strong in the middle" from 0.6, else "narrower"."""
    says = {}
    for name, c in e.CRAFTS.items():
        for v in (c.slowest_kmh, c.usual_kmh, c.fastest_kmh):
            f = e.figures(e.Setup(name, v))
            says[name, v] = "edge" if f.strongest_deg >= 15 else "even" if f.middle >= 0.6 else "narrow"
    assert [k for k, v in says.items() if v == "even"] == [("duck", 1.6), ("tanker", 20.0), ("speedboat", 10.0)]
    assert [k for k, v in says.items() if v == "narrow"] == [("speedboat", 54.0), ("speedboat", 60.0)]


def test_where_the_page_calls_the_edge_weaker_it_has_less_than_half_the_strength():
    """The speedboat from 29 km/h on: at first the edge is not faint yet, so the page says "weaker", not "weak"."""
    assert e.figures(e.Setup("speedboat", 28.0)).strongest_deg >= 15
    for v in (29.0, 30.0, 40.0, 54.0, 60.0):
        assert e.figures(e.Setup("speedboat", v)).strongest_deg < 15
        assert e.fan("speedboat", v)[39] < 0.45
    assert e.fan("speedboat", 29.0)[39] > 0.4


def test_the_push_damps_only_waves_much_shorter_than_itself():
    """``P`` by hand, for the speedboat's push of 5 m: a wave many times as long comes through whole, one shorter hardly."""

    def push(times_as_long: float) -> float:
        return math.exp(-((1 / times_as_long) ** 2))

    b = e.figures(BOAT)
    assert b.behind_m / e.CRAFTS["speedboat"].size_m > 28 and push(28) > 0.99
    assert push(0.5) < 0.02

    # Faster, the waves that run further aside than the edge's carry more of the sum, and they lie further in.
    def aside(s: e.Setup) -> float:
        return sum(share for along, _, share in e.waves(s) if along > math.sqrt(1.5))

    assert aside(e.Setup("speedboat", 10.0)) < aside(e.Setup("speedboat", 30.0)) < aside(BOAT)
    assert e.ray_deg(75) < e.ray_deg(60) < e.ray_deg(e.edge_wave_deg())


def test_the_picture_adds_up_200_to_nearly_1000_pairs_of_waves():
    """Every speed the page's sliders have: tenths of a km/h for the duck, whole ones for the others."""
    pairs = []
    for name, c in e.CRAFTS.items():
        tenths = range(round(10 * c.slowest_kmh), round(10 * c.fastest_kmh) + 1, 1 if name == "duck" else 10)
        pairs += [len(e.waves(e.Setup(name, t / 10))) for t in tenths]
    assert (min(pairs), max(pairs)) == (200, 955)


def test_a_few_directions_fill_all_the_water_all_of_them_only_the_v():
    """Far outside the V, at 35 degrees: the sum up to 30 degrees leaves waves there, the whole one next to none; just
    outside it they only fade."""
    f = e.figures(TANKER)

    def along(upto: float, deg: float) -> float:
        s, a = e.Setup("tanker", 27.0, upto), math.radians(deg)
        far = [f.behind_m * (2.4 + 3.6 * i / 40) for i in range(40)]
        return math.sqrt(sum(e.level(s, r * math.cos(a), r * math.sin(a)) ** 2 for r in far) / len(far))

    assert along(30.0, 35) > 5 * along(90.0, 35)
    assert along(90.0, 35) < 0.02 * along(90.0, 17.6)
    assert along(90.0, 17.6) > along(90.0, 22) > along(90.0, 26) > 0.1 * along(90.0, 17.6)
    # Beyond the last direction the push raises nothing worth adding; the page's run stops there.
    assert 60 < f.last_deg < 70
    assert e.waves(e.Setup("tanker", 27.0, 70.0)) == e.waves(TANKER)
    assert len(e.waves(e.Setup("tanker", 27.0, 1.0))) >= 1
    assert sum(share for _, _, share in e.waves(TANKER)) == pytest.approx(1, rel=1e-12)


def test_nothing_runs_ahead_of_the_ship_and_both_sides_are_the_same():
    assert e.level(DUCK, -1.0, 0.0) == 0.0 == e.level(DUCK, 0.0, 0.2)
    assert e.level(DUCK, 0.7, 0.2) == e.level(DUCK, 0.7, -0.2)


def test_the_measured_ships():
    """Rabaud and Moisy (2013): 18.6 ± 1.8 degrees up to a ratio of 0.5; a speedboat of 1.03 at 9 degrees."""
    assert abs(e.figures(TANKER).strongest_deg - 18.6) < 1.8
    assert math.degrees(math.asin(1 / 3)) - 18.6 < 1.8
    cargo_ship, speedboat = 20, 9
    assert speedboat < 18.6 - 1.8 < cargo_ship


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"craft": "swan"}, "duck, tanker, speedboat"),
        ({"speed_kmh": 5.0}, r"the duck goes 1\.6 to 3 km/h"),
        ({"speed_kmh": math.nan}, r"1\.6 to 3"),
        ({"upto_deg": 0.0}, "1 to 90 degrees"),
        ({"upto_deg": 91.0}, "1 to 90 degrees"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_a_wave_at_a_right_angle_keeps_up_with_nothing():
    with pytest.raises(ValueError, match="less than 90"):
        e.ray_deg(90)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("shipwake")}
    assert list(found) == ["edge", "behind", "crests", "sum", "plateau", "fast"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert not r.derived
    assert f"{found['edge'].expected:.2f}" == "19.47"
    assert f"{found['behind'].expected:.2f}" == "36.03"
    assert f"{found['crests'].expected:.2f}" == "24.02"
    assert f"{found['plateau'].expected:.1f}" == "18.6" and f"{found['plateau'].measured:.1f}" == "17.6"
    assert f"{found['fast'].expected:.2f}" == "6.00" and f"{found['fast'].measured:.2f}" == "6.06"
    assert f"{found['sum'].expected:.4f}" == "-0.2607"
