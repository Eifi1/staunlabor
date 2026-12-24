"""How fast rain falls, the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the 2 mm drop's
24.1 km/h from 2 km and 23.9 from a roof's 10 m, 713 km/h and 876 times the
energy without air; 95 % of the end speed after 5.6 m and never more than 7.4;
drizzle's 7.4 and a 5 mm drop's 33 km/h, a rigid ball's good 40, less than the
model without its second factor; the Reynolds number 895, the drag's factors 15.9, 1.14 and 2.37; a cloud droplet's 1.2 cm/s,
46 hours and a million of them in a drop; the shape's 92 and 71 %; Gunn and
Kinzer's speeds within 4 % from 0.2 mm up; the fall against a finer step and its
energy account; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import raindrop_fall as r
from staunlabor.domain.experiments import raindrop_figures

pytestmark = pytest.mark.unit

PAGE = r.Drop()
KMH = 3.6


def _mm(d: float, h: float = 2000.0) -> r.RaindropFigures:
    return raindrop_figures(r.Drop(diameter_m=d / 1000, height_m=h))


def test_the_page_s_drop_arrives_at_24_km_h_from_2_km_and_as_good_as_that_from_a_roof():
    assert PAGE.diameter_m == 0.002 and PAGE.height_m == 2000.0
    cloud, roof = raindrop_figures(PAGE), _mm(2, 10)
    assert f"{cloud.ground_ms * KMH:.1f}" == "24.1" and f"{roof.ground_ms * KMH:.1f}" == "23.9"
    assert cloud.ground_ms == cloud.end_ms and roof.ground_ms > 0.99 * roof.end_ms
    # From a cloud it falls for five minutes.
    assert f"{cloud.fall_s / 60:.1f}" == "5.0"


def test_without_air_it_would_be_713_km_h_and_876_times_the_energy():
    f = raindrop_figures(PAGE)
    assert f"{f.bare_ms:.0f}" == "198" and f"{f.bare_ms * KMH:.0f}" == "713"
    assert f"{f.bare_s:.1f}" == "20.2"
    assert f"{(f.bare_ms / f.ground_ms) ** 2:.0f}" == "876"
    # Whatever the drop's size.
    assert _mm(0.02).bare_ms == _mm(6).bare_ms == f.bare_ms


def test_95_percent_of_the_end_speed_after_5_6_m_and_never_more_than_7_4():
    f = raindrop_figures(PAGE)
    assert f"{f.nearly_m:.1f}" == "5.6"
    # Van Boxel's own run, a drop of 1 mm.
    assert f"{_mm(1).nearly_m:.1f}" == "2.2"
    ways = [_mm(k / 10).nearly_m for k in range(1, 61)]
    assert 7.3 < max(ways) < 7.4


def test_the_size_counts_drizzle_7_4_and_a_big_drop_33_km_h_until_the_air_flattens_it():
    assert f"{_mm(0.5).ground_ms * KMH:.1f}" == "7.4"
    assert f"{_mm(5).ground_ms * KMH:.0f}" == "33"
    # Hardly any falls faster than about 9 m/s: the largest the page lets fall, 9.3.
    ends = [r.end_ms(k / 1e4) for k in range(1, 61)]
    assert all(a < b for a, b in pairwise(ends)) and f"{ends[-1]:.1f}" == "9.3"
    assert all(v < 1000 for _, v in r.MEASURED)


def _ball_drag(re: float) -> float:
    """A smooth ball's drag coefficient: F. A. Morrison, "Data Correlation for Drag Coefficient for Sphere"
    (Michigan Technological University, 2013), eq. (1)."""
    late = re / 263_000
    return (
        24 / re + 2.6 * (re / 5) / (1 + (re / 5) ** 1.52) + 0.411 * late**-7.94 / (1 + late**-8.0) + re**0.80 / 461_000
    )


def _ball_ms(d: float) -> float:
    """How fast a rigid ball of a drop's size and weight falls in the page's air."""
    low, high = 1e-6, r.stokes_ms(d)
    for _ in range(100):
        v = (low + high) / 2
        drag = 0.75 * _ball_drag(r.reynolds(d, v)) * r.AIR_KG_M3 * v * v / (r.WATER_KG_M3 * d)
        low, high = (v, high) if drag < r.G else (low, v)
    return low


def test_a_rigid_ball_of_5_mm_reaches_a_good_40_km_h_and_the_first_factor_alone_brakes_it_too_little():
    assert 41 < _ball_ms(0.005) * KMH < 43
    # Slower than a ball, the drop is flattened; faster than one, the model without its second factor is no ball.
    assert r.end_ms(0.005) < _ball_ms(0.005) < r.end_ms(0.005, flat=False)
    assert f"{r.end_ms(0.005, flat=False) * KMH:.0f}" == "56"
    for d in (0.0015, 0.002, 0.003, 0.004, 0.005, 0.006):
        assert _ball_ms(d) < 0.96 * r.end_ms(d, flat=False)
        re = r.reynolds(d, r.end_ms(d))
        assert 24 / re * r.stirring(re) < _ball_drag(re)


def test_the_drag_s_factors_at_the_end_speed():
    d, v = 0.002, r.end_ms(0.002)
    assert f"{r.reynolds(d, v):.0f}" == "895"
    assert f"{r.stirring(r.reynolds(d, v)):.1f}" == "15.9"
    assert f"{r.flattening(r.weber(d, v)):.2f}" == "1.14"
    assert f"{r.flattening(r.weber(0.005, r.end_ms(0.005))):.2f}" == "2.37"
    # Drizzle is all but round: 0.2 %.
    assert f"{100 * (r.flattening(r.weber(0.0005, r.end_ms(0.0005))) - 1):.1f}" == "0.2"
    # At rest nothing drags, and neither factor adds anything.
    assert r.stirring(0.0) == 1.0 and r.flattening(0.0) == pytest.approx(1.0, rel=1e-15) and r.braking(d, 0.0) == 0.0
    # The constants the page prints.
    assert (r.G, r.WATER_KG_M3, r.AIR_KG_M3, r.AIR_PA_S, r.SURFACE_N_M) == (9.81, 1000.0, 1.2041, 18e-6, 0.073)
    assert (r.STIR, r.FLAT_A, r.FLAT_B, r.FLAT_C) == (0.16, 0.013, 2.28, 2.12)


def test_at_the_end_speed_the_drag_is_the_weight():
    for d in (1e-5, 2e-5, 1e-4, 1e-3, 2e-3, 6e-3):
        v = r.end_ms(d)
        assert r.braking(d, v) == pytest.approx(r.G, rel=1e-12)
        # The force itself, 3π·d·µ·V·C_t·C_d, against ρw·π·d³/6·g.
        force = 3 * math.pi * d * r.AIR_PA_S * v * r.stirring(r.reynolds(d, v)) * r.flattening(r.weber(d, v))
        assert force == pytest.approx(r.mass_kg(d) * r.G, rel=1e-12)


def test_a_cloud_droplet_sinks_1_2_cm_a_second_and_a_million_make_a_drop():
    f = _mm(0.02)
    assert f"{100 * f.end_ms:.1f}" == "1.2" and f"{f.fall_s / 3600:.0f}" == "46"
    assert f"{100 * r.stokes_ms(2e-5):.2f}" == "1.21"
    assert 0.98 < f.end_ms / r.stokes_ms(2e-5) < 1
    assert raindrop_figures(PAGE).droplets == pytest.approx(1e6, rel=1e-12)
    # Twice as big, four times as fast.
    assert r.stokes_ms(4e-5) == pytest.approx(4 * r.stokes_ms(2e-5), rel=1e-14)


def test_the_shape_92_percent_at_2_mm_71_at_5_mm_and_a_ball_when_tiny():
    assert f"{100 * r.axis_ratio(0.002):.0f}" == "92" and f"{100 * r.axis_ratio(0.005):.0f}" == "71"
    assert r.axis_ratio(1e-5) == pytest.approx(1.0, abs=1e-4)
    # Green's radius of the ratio found is the drop's.
    for d in (1e-3, 2e-3, 6e-3):
        q = r.axis_ratio(d)
        length = math.sqrt(r.SURFACE_N_M / (r.G * (r.WATER_KG_M3 - r.AIR_KG_M3)))
        assert length * q ** (-1 / 6) * math.sqrt(q**-2 - 2 * q ** (-1 / 3) + 1) == pytest.approx(d / 2, rel=1e-9)
    # The page ends where drops tend to break up.
    assert r.MOST_M == 0.006


def test_the_measured_speeds_are_met_within_4_percent_from_0_2_mm_up():
    off = {d: r.end_ms(d / 1000) * 100 / v - 1 for d, v in r.MEASURED}
    assert max(abs(x) for d, x in off.items() if d >= 0.2) < 0.04
    assert f"{100 * off[2.0]:.1f}" == "3.1" and off[2.0] == max(off.values())
    # The finest of them, 0.1 mm, is met worse: 8 % too slow.
    assert f"{100 * off[0.1]:.0f}" == "-8"
    table = dict(r.MEASURED)
    assert table[5.8] - table[5.0] == 8.0 and max(table) == 5.8


def _finer(d: float, steps: int, t: float) -> tuple[float, float]:
    """The midpoint rule in ``steps`` equal steps to ``t``: another method than the engine's."""
    h, v, z = t / steps, 0.0, 0.0
    for _ in range(steps):
        middle = v + h / 2 * (r.G - r.braking(d, v))
        v += h * (r.G - r.braking(d, middle))
        z += h * middle
    return v, z


def test_the_fall_holds_against_another_method_and_the_energy_account():
    for d in (5e-4, 2e-3, 6e-3):
        way = r.fall(d)
        k = 100
        v, z = _finer(d, 20_000, k * way.step_s)
        assert way.speeds[k] == pytest.approx(v, rel=1e-6) and way.depths[k] == pytest.approx(z, rel=1e-6)
        # A drop never slows down, and ends at its end speed.
        assert all(b >= a for a, b in pairwise(way.speeds))
        assert way.speeds[-1] == pytest.approx(way.end_ms, rel=1e-12)
        # The height's energy is the motion's and what the air took: Σ braking·V·dt.
        n = len(way.speeds) - 1
        taken = sum(r.braking(d, v) * v for v in way.speeds[1:n]) * way.step_s
        taken += (r.braking(d, way.speeds[n]) * way.speeds[n]) * way.step_s / 2
        assert r.G * way.depths[n] == pytest.approx(way.speeds[n] ** 2 / 2 + taken, rel=1e-3)


def test_when_and_where_answer_each_other():
    way = r.fall(0.002)
    for z in (0.004, 0.5, 5.6, 80.0, 2000.0):
        assert r.state_at(way, r.time_to(way, z))[1] == pytest.approx(z, rel=1e-12)
    assert r.time_to(way, 0.0) == 0.0 and r.state_at(way, 0.0) == (0.0, 0.0)
    # From a table's edge it is still almost a free fall.
    assert r.state_at(way, 0.05)[0] == pytest.approx(r.G * 0.05, rel=0.01)


@pytest.mark.parametrize(
    ("values", "words"),
    [
        ({"diameter_m": 0.0}, "0.01 to 6 mm"),
        ({"diameter_m": 0.0061}, "0.01 to 6 mm"),
        ({"diameter_m": math.nan}, "0.01 to 6 mm"),
        ({"height_m": 0.1}, "0.5 to 5000 m"),
        ({"height_m": math.inf}, "0.5 to 5000 m"),
    ],
)
def test_a_drop_out_of_bounds_is_refused(values: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        r.Drop(**values)


def test_moments_depths_and_sizes_out_of_bounds_are_refused():
    way = r.fall(0.002)
    with pytest.raises(ValueError, match="starts at naught"):
        r.state_at(way, -1.0)
    with pytest.raises(ValueError, match="down, not up"):
        r.time_to(way, -1.0)
    for ask in (r.end_ms, r.fall, r.axis_ratio):
        with pytest.raises(ValueError, match=r"0\.01 to 6 mm"):
            ask(0.01)


def test_the_checks_say_what_they_say():
    cases = {c.key: c for c in results("raindrop")}
    assert list(cases) == ["droplet", "drizzle", "two_mm", "largest", "run_up", "no_air"]
    assert all(c.deviation <= c.tolerance for c in cases.values())
    assert f"{cases['droplet'].expected:.2f}" == "1.21" and f"{100 * cases['droplet'].deviation:.0f}" == "1"
    assert f"{100 * cases['two_mm'].deviation:.1f}" == "3.1"
    assert cases["drizzle"].expected == 206.0 and cases["largest"].expected == 917.0
    assert f"{cases['no_air'].expected:.1f}" == "198.1" and cases["run_up"].expected == 5.6
