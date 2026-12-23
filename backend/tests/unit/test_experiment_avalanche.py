"""When a slope lets go, the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: friction alone
holding up to 29.7 degrees, 27.5 to 34.2 for the greatest spread measured; the
slab that stays at 29 degrees and goes at 31, at up to 41 km/h; the whole
layer's 2.4 times the pull, and 2 m at 45 degrees where it is not enough; the
page's avalanche with its 50 km/h, 25 s and 50 m, the large one's 100 km/h after
12 s and 104 at most; the counts and measurements the prose quotes; the run
against another method, the closed solution and its energy account; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import avalanche_figures
from staunlabor.domain.experiments import snow_avalanche as a

pytestmark = pytest.mark.unit

PAGE = a.Snowpack()
LARGE = a.Snowpack(slab_m=2.0, size="large")
KMH = 3.6
#: SLF, "Avalanche types" (slf.ch, read on 2026-12-23): "Powder avalanches can reach a speed of 300 km/h".
POWDER_KMH = 300


def test_friction_alone_holds_up_to_29_7_degrees_and_27_5_to_34_2_as_measured():
    assert (a.CRACK, a.CRACK_LEAST, a.CRACK_MOST) == (0.57, 0.52, 0.68)
    assert [f"{a.rest_deg(mu):.1f}" for mu in (0.57, 0.52, 0.68)] == ["29.7", "27.5", "34.2"]
    # The gentlest slope SLF names for a slab lies just above it, inside the band.
    assert a.rest_deg(a.CRACK_LEAST) < a.rest_deg(a.CRACK) < a.SLAB_DEG < a.rest_deg(a.CRACK_MOST)


def test_a_slab_stays_at_29_degrees_and_goes_at_31_up_to_41_km_h():
    stays, goes = avalanche_figures(a.Snowpack(slope_deg=29)), avalanche_figures(a.Snowpack(slope_deg=31))
    assert not stays.slides and a.start_ms2(29, a.CRACK) < 0
    assert (stays.start_ms2, stays.top_ms, stays.top_s, stays.run_s, stays.beyond_m) == (0, 0, 0, 0, 0)
    assert a.run(a.Snowpack(slope_deg=29)) == a.Run((0.0,), (0.0,), (0.0,))
    assert goes.slides and f"{goes.top_ms * KMH:.0f}" == "41"
    # Slowly at first: less than a sixth of the page's slab's start.
    assert goes.start_ms2 < avalanche_figures(PAGE).start_ms2 / 6


def test_after_the_crack_neither_thickness_nor_weight_counts():
    starts = {avalanche_figures(a.Snowpack(slab_m=h)).start_ms2 for h in (0.1, 0.5, 3.0)}
    assert len(starts) == 1
    for deg in (15, 29, 30, 38, 60):
        assert len({avalanche_figures(a.Snowpack(slope_deg=deg, slab_m=h)).slides for h in (0.1, 3.0)}) == 1
    # Friction and pull both grow with the slab.
    thin, thick = avalanche_figures(a.Snowpack(slab_m=0.5)), avalanche_figures(a.Snowpack(slab_m=2.0))
    assert thick.pull_pa == pytest.approx(4 * thin.pull_pa) and thick.grip_pa == pytest.approx(4 * thin.grip_pa)


def test_the_whole_layer_holds_2_4_times_the_pull_and_2_m_at_45_degrees_not():
    f = avalanche_figures(PAGE)
    assert (PAGE.slope_deg, PAGE.slab_m, PAGE.friction, PAGE.size) == (38.0, 0.5, 0.57, "small")
    assert f"{f.holds:.1f}" == "2.4" and f.glue_pa == a.GLUE_PA == 1000.0
    assert f"{f.pull_pa:.0f}" == "604" and f"{f.grip_pa:.0f}" == "441"
    assert avalanche_figures(a.Snowpack(slope_deg=45, slab_m=2.0)).holds < 1
    # The steeper, the more of the weight pulls and the less presses.
    steps = [avalanche_figures(a.Snowpack(slope_deg=d)) for d in range(15, 61, 5)]
    assert all(p.pull_pa < q.pull_pa and p.grip_pa > q.grip_pa for p, q in pairwise(steps))


def test_the_page_s_avalanche_50_km_h_25_s_and_50_m_beyond_the_foot():
    f = avalanche_figures(PAGE)
    assert f"{f.top_ms * KMH:.0f}" == f"{f.end_ms * KMH:.0f}" == "50"
    assert f"{f.run_s:.0f}" == "25" and f"{f.beyond_m:.0f}" == "50"
    assert (a.SLOPE_M, a.BEND_M, a.BLOCK_M) == (200.0, 50.0, 20.0)
    assert (a.G, a.SNOW_KG_M3, a.TURBULENT, a.FLOW) == (9.81, 200.0, 1000.0, {"small": 0.300, "large": 0.155})


def test_the_large_one_100_km_h_after_12_s_and_104_at_most_within_slf_s_speeds():
    f, way = avalanche_figures(LARGE), a.run(LARGE)
    first = next(t for t, v in zip(way.times, way.speeds, strict=True) if v * KMH >= 100)
    assert f"{first:.0f}" == "12" and f"{f.top_ms * KMH:.0f}" == "104"
    least, most = a.DRY_KMH
    assert (least, most) == (50.0, 200.0) and least < f.top_ms * KMH < most
    assert most < POWDER_KMH
    # Nothing the page can set leaves that range upwards.
    fastest = a.Snowpack(slope_deg=60, slab_m=3, friction=0.52, size="large")
    assert avalanche_figures(fastest).top_ms * KMH < most


def test_four_times_as_thick_twice_as_fast_on_an_endless_slope():
    assert a.end_ms(38, 2.0, "small") == pytest.approx(2 * a.end_ms(38, 0.5, "small"), rel=1e-14)
    assert f"{a.end_ms(38, 2.0, 'small') * KMH:.0f}" == "99"
    # On a slope gentler than its friction the flow has no end speed.
    assert a.end_ms(15, 1.0, "small") == 0.0


def test_the_counts_and_measurements_the_prose_quotes():
    assert a.OBSERVED == 617 and a.OBSERVED_DEG == (36.0, 38.0, 40.0) and a.OBSERVED_MEAN_DEG == 38.7
    assert f"{a.OBSERVED_SLAB_M:.1f}" == "0.5"
    assert (a.EARLIER, a.EARLIER_DEG) == (205, 25.0) and a.LOOSE_DEG == 40.0
    assert (a.DEATHS_A_YEAR, a.DEATHS_A_YEAR_LATELY) == (24, 21)


def _finer(snow: a.Snowpack, until: float) -> tuple[float, float]:
    """The flow by the midpoint rule in steps of a millisecond, to the time ``until``: another method."""
    speed = math.sqrt(2 * a.start_ms2(snow.slope_deg, snow.friction) * a.BLOCK_M)
    t, way, h = speed / a.start_ms2(snow.slope_deg, snow.friction), a.BLOCK_M, 1e-3

    def gains(s: float, v: float) -> float:
        psi = a.angle_at(snow.slope_deg, s)
        return a.G * (math.sin(psi) - a.FLOW[snow.size] * math.cos(psi) - v * v / (a.TURBULENT * snow.slab_m))

    for _ in range(round((until - t) / h)):
        middle = speed + h / 2 * gains(way, speed)
        halfway = way + h / 2 * speed
        speed, way = speed + h * gains(halfway, middle), way + h * middle
    return speed, way


def test_the_run_holds_against_another_method_on_the_slope_and_in_the_bend():
    for snow in (PAGE, LARGE, a.Snowpack(slope_deg=31)):
        way = a.run(snow)
        for part in (0.5, 0.8, 0.95):
            t = part * way.times[-1]
            speed, along = _finer(snow, t)
            there, v = a.state_at(way, t)
            assert v == pytest.approx(speed, abs=0.02) and there == pytest.approx(along, abs=0.05)


def test_the_run_starts_and_ends_at_rest_and_only_goes_forward():
    for snow in (PAGE, LARGE, a.Snowpack(slope_deg=30), a.Snowpack(slope_deg=60, slab_m=3, size="large")):
        way = a.run(snow)
        assert way.speeds[0] == way.speeds[-1] == 0 and min(way.speeds[1:-1]) > 0
        assert all(q > p for p, q in pairwise(way.times)) and all(q >= p for p, q in pairwise(way.ways))
        assert a.state_at(way, way.times[-1] + 100)[0] == way.ways[-1]


def test_the_ground_bends_evenly_from_the_slope_to_level():
    assert a.angle_at(38, 0) == a.angle_at(38, a.SLOPE_M) == pytest.approx(math.radians(38))
    assert a.angle_at(38, a.SLOPE_M + a.BEND_M / 2) == pytest.approx(math.radians(19))
    assert a.angle_at(38, a.SLOPE_M + a.BEND_M) == a.angle_at(38, 1000) == 0


@pytest.mark.parametrize(
    ("values", "words"),
    [
        ({"slope_deg": 14.9}, "15 to 60 degrees"),
        ({"slope_deg": math.nan}, "15 to 60 degrees"),
        ({"slab_m": 0.0}, r"0\.1 to 3 m thick"),
        ({"slab_m": math.inf}, r"0\.1 to 3 m thick"),
        ({"friction": 0.5}, r"0\.52 to 0\.68"),
        ({"size": "huge"}, "small or large"),
    ],
)
def test_snow_out_of_bounds_is_refused(values: dict, words: str):
    with pytest.raises(ValueError, match=words):
        a.Snowpack(**values)


def test_a_moment_before_the_start_is_refused():
    with pytest.raises(ValueError, match="starts at naught"):
        a.state_at(a.run(PAGE), -0.1)


def test_the_checks_say_what_they_say():
    cases = {c.key: c for c in results("avalanche")}
    assert list(cases) == ["rest", "roughest", "start", "intact", "foot", "thicker"]
    assert all(c.deviation <= c.tolerance for c in cases.values())
    assert cases["rest"].expected == 30.0 and cases["roughest"].expected == 34.0
    assert f"{cases['start'].expected:.2f}" == "1.63" and f"{cases['intact'].expected:.2f}" == "2.39"
    assert f"{a.G / cases['start'].expected:.0f}" == "6"
    assert f"{cases['foot'].expected:.1f}" == "13.8" and f"{cases['foot'].expected * KMH:.0f}" == "50"
    assert cases["thicker"].expected == 2.0
    # The numbers its sentences work by hand.
    psi = math.radians(38)
    assert f"{math.sin(psi):.4f}" == "0.6157" and f"{math.cos(psi):.4f}" == "0.7880"
    assert f"{a.SNOW_KG_M3 * a.G * 0.5 * math.cos(psi):.0f}" == "773"
    # At 34 degrees the roughest layer just holds; at 30 the average one just does not.
    assert not avalanche_figures(a.Snowpack(slope_deg=34, friction=0.68)).slides
    assert avalanche_figures(a.Snowpack(slope_deg=30)).slides
