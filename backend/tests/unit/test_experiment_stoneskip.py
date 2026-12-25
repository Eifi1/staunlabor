"""The stone that skips over water (``stoneskip``): every figure the page, its checks and its section in the docs state,
and the model's behaviour behind them."""

from __future__ import annotations

import functools
import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import stoneskip as checks
from staunlabor.domain.experiments import stone_skipping as engine
from staunlabor.domain.experiments import stoneskip_figures as figures
from staunlabor.domain.experiments import stoneskip_follow as follow
from staunlabor.domain.experiments.stone_skipping import Flight, StoneskipFigures, Throw

pytestmark = pytest.mark.unit

PAGE = Throw()
#: The world record, Kurt Steiner, 6 September 2013 (Wikipedia, "Stone skipping", after Guinness).
RECORD_SKIPS = 88


@functools.cache
def _thrown(throw: Throw) -> tuple[Flight, StoneskipFigures]:
    flight = follow(throw)
    return flight, figures(throw, flight)


def _shown(throw: Throw) -> StoneskipFigures:
    return _thrown(throw)[1]


def test_the_page_s_stone_skips_ten_times_over_nine_metres():
    f = _shown(PAGE)
    assert (PAGE.speed_m_s, PAGE.down_deg, PAGE.tilt_deg, PAGE.spin_hz) == (12.0, 10.0, 20.0, 14.0)
    assert (PAGE.diameter_m, PAGE.thickness_m) == (0.05, 0.00275)
    assert f"{PAGE.speed_m_s * 3.6:.0f}" == "43"
    assert f.skips == 10 and f.ending == "sinks" and f"{f.way_m:.1f}" == "9.3"
    assert f"{1000 * f.mass_kg:.1f}" == "14.6" and f"{f.held_touches:.1f}" == "19.7"
    # Radius over thickness, as Nagahiro and Hayakawa give it for the experiment's disc.
    assert f"{PAGE.diameter_m / 2 / PAGE.thickness_m:.1f}" == "9.1"
    assert 8 * f.skips < RECORD_SKIPS


def test_the_first_touch_takes_13_ms_presses_with_64_weights_and_costs_1_2_m_s():
    f = _shown(PAGE)
    assert f.first_touch_s is not None
    assert f"{1000 * f.first_touch_s:.0f}" == "13" and f"{f.load:.0f}" == "64"
    assert f.lost_m_s is not None and f"{f.lost_m_s:.1f}" == "1.2"
    assert f.first_hop_m is not None and f"{f.first_hop_m:.2f}" == "2.45"


def test_hop_by_hop_it_loses_its_upward_speed_and_still_goes_7_5_m_s_at_the_last_touch():
    flight, f = _thrown(PAGE)
    ups = [t.up_m_s for t in flight.touches[:-1]]
    assert all(a > b for a, b in itertools.pairwise(ups))
    assert all(t.up_m_s < t.down_m_s for t in flight.touches[:-1])
    hops = [2 * t.forward_out_m_s * t.up_m_s / engine.G for t in flight.touches[:-1]]
    assert f"{hops[-1]:.2f}" == "0.08"
    # Upwards 3 % is left of what it came down with, forwards nearly two thirds.
    assert f"{100 * ups[-1] / flight.touches[0].down_m_s:.0f}" == "3"
    assert f"{f.last_m_s:.1f}" == "7.5" and f"{f.last_m_s / flight.touches[0].forward_m_s:.2f}" == "0.63"
    # The hop is the parabola between two touches.
    for a, b, hop in zip(flight.touches, flight.touches[1:], hops, strict=False):
        assert b.at_m == pytest.approx(a.at_m + a.covers_m + hop, rel=1e-12)
        assert b.down_m_s == a.up_m_s and b.forward_m_s == a.forward_out_m_s


def test_steep_slow_or_without_spin_it_does_not_get_far():
    assert _shown(replace(PAGE, down_deg=60.0)).skips == 0
    slow = _shown(replace(PAGE, speed_m_s=3.0))
    assert slow.skips == 0 and slow.least_m_s is not None and f"{slow.least_m_s:.1f}" == "3.3"
    lazy = _shown(replace(PAGE, spin_hz=5.0))
    assert lazy.skips == 2 and lazy.ending == "topples" and f"{lazy.held_touches:.1f}" == "2.5"
    still = _shown(replace(PAGE, spin_hz=0.0))
    assert still.skips == 0 and still.ending == "topples" and still.held_touches == 0 and still.way_m == 0


def test_a_first_touch_that_does_not_let_it_out_has_no_length_and_a_toppling_one_no_push():
    for throw in (replace(PAGE, down_deg=60.0), replace(PAGE, speed_m_s=3.0)):
        sunk = _shown(throw)
        assert sunk.ending == "sinks" and sunk.first_touch_s is None and sunk.load is not None and sunk.load > 1
    for spin in (0.0, 3.0):
        toppled = _shown(replace(PAGE, spin_hz=spin))
        assert toppled.ending == "topples" and toppled.first_touch_s is None and toppled.load is None


def test_at_25_m_s_the_spin_ends_it_after_19():
    fast = _shown(replace(PAGE, speed_m_s=25.0))
    assert fast.skips == 19 and fast.ending == "topples"
    spun = _shown(replace(PAGE, speed_m_s=25.0, spin_hz=20.0))
    assert spun.skips == 28 and spun.ending == "sinks" and spun.skips < RECORD_SKIPS


def test_at_12_m_s_16_to_24_degrees_give_the_most_skips():
    tilts = [2.0 + 2 * i for i in range(35)]
    counts = engine.skips_by_tilt(PAGE, tilts)
    assert max(counts) == 10
    assert [tilt for tilt, count in zip(tilts, counts, strict=True) if count == 10] == [16, 18, 20, 22, 24]
    assert counts[0] == 0 and counts[tilts.index(4)] == 3 and counts[tilts.index(50)] == 3


def test_the_model_s_least_speed_lies_at_26_degrees_the_experiment_s_at_20():
    tilts = [float(a) for a in range(10, 60)]
    found = engine.valley(PAGE, tilts)
    least = found.least_m_s
    lowest = min(v for v in least if v is not None)
    # Flat at the bottom: 26 and 27 degrees differ by a thousandth.
    assert tilts[least.index(lowest)] in (26, 27) and f"{lowest:.1f}" == "3.1"
    assert min(v for _, v in found.measured) == checks.MEASURED_M_S == 2.6
    assert [a for a, v in found.measured if v == 2.6] == [20, 24]
    at_20 = least[tilts.index(20)]
    assert at_20 is not None and f"{at_20:.1f}" == "3.2"
    # From 10 to 42 degrees the model asks for more than was measured, or as much.
    for tilt, measured in found.measured[2:7]:
        assert least[tilts.index(tilt)] > measured - 0.05
    # No speed up to 40 m/s is enough at 20 degrees down and 70 of tilt: their sum is a right angle.
    assert engine.least_speed_m_s(Throw(down_deg=20.0, tilt_deg=70.0)) is None


def test_carried_level_it_needs_a_metre_a_second_and_flatter_far_more():
    assert f"{_shown(PAGE).carry_m_s:.2f}" == "0.97" and f"{_shown(PAGE).carry_m_s * 3.6:.1f}" == "3.5"
    assert f"{engine.carry_speed_m_s(replace(PAGE, tilt_deg=5.0)):.1f}" == "3.7"
    # The brake for every newton of lift: 0.09 at 5 degrees, 0.36 at 20, as much as the lift at 45.
    assert f"{math.tan(math.radians(5)):.2f}" == "0.09" and f"{math.tan(math.radians(20)):.2f}" == "0.36"
    assert math.tan(math.radians(45)) == pytest.approx(1)


def test_the_wet_part_is_half_the_disc_at_half_its_length():
    depth = PAGE.diameter_m / 2 * math.sin(math.radians(PAGE.tilt_deg))
    whole = math.pi * (PAGE.diameter_m / 2) ** 2
    assert engine.wet_m2(PAGE, depth) == pytest.approx(whole / 2, rel=1e-12)
    assert engine.wet_m2(PAGE, 0.0) == 0 and engine.wet_m2(PAGE, 1.0) == pytest.approx(whole, rel=1e-15)
    # Summed in strips.
    r, strips = PAGE.diameter_m / 2, 100_000
    way = 0.6 * r
    summed = sum(2 * math.sqrt(r * r - (r - (k + 0.5) * way / strips) ** 2) for k in range(strips)) * way / strips
    assert engine.wet_m2(PAGE, way * math.sin(math.radians(PAGE.tilt_deg))) == pytest.approx(summed, rel=1e-6)


def test_the_count_alone_is_the_flight_s():
    """The count stops as the disc turns downwards again; the flight goes on, and never comes out after all."""
    throws = [
        Throw(v, b, a, d, h, 20.0)
        for v, b, a in itertools.product((3.0, 12.0, 25.0), (2.0, 10.0, 45.0), (5.0, 20.0, 45.0))
        for d, h in ((0.05, 0.00275), (0.12, 0.002))
    ]
    counts = [engine.skips(t) for t in throws]
    assert counts == [len(follow(t).touches) - 1 for t in throws]


def test_the_time_loop_s_step_is_fine_enough(monkeypatch):
    coarse = _shown(PAGE)
    monkeypatch.setattr(engine, "STEPS_A_RADIUS", 80)
    fine = figures(PAGE, follow(PAGE))
    assert fine.skips == coarse.skips
    assert coarse.way_m == pytest.approx(fine.way_m, rel=1e-5)
    assert coarse.last_m_s == pytest.approx(fine.last_m_s, rel=1e-5)
    assert coarse.load == pytest.approx(fine.load, rel=2e-4)


def test_thinner_and_smaller_discs_skip_more_often_at_the_same_speed():
    assert _shown(replace(PAGE, thickness_m=0.01)).skips == 7
    big = _shown(replace(PAGE, diameter_m=0.08, thickness_m=0.01))
    assert big.skips == 5 and f"{1000 * big.mass_kg:.0f}" == "136"


def test_a_wider_disc_of_the_same_thickness_skips_less_often_while_the_spin_lasts():
    widths = (0.03, 0.04, 0.05, 0.06, 0.08, 0.10, 0.12)
    assert [engine.skips(replace(PAGE, diameter_m=d, spin_hz=20.0)) for d in widths] == [13, 11, 10, 9, 8, 7, 7]
    assert [engine.skips(replace(PAGE, diameter_m=d)) for d in widths] == [11, 11, 10, 9, 8, 7, 7]
    # The weight grows as the area: the speed that carries it is the same.
    carried = [engine.carry_speed_m_s(replace(PAGE, diameter_m=d)) for d in widths]
    assert carried == pytest.approx([carried[0]] * len(widths), rel=1e-12)
    # Where the spin ends it, the wider one holds its tilt longer.
    assert [engine.skips(replace(PAGE, diameter_m=d, spin_hz=5.0)) for d in (0.05, 0.12)] == [2, 6]


def test_the_engine_refuses_what_no_throw_can_be():
    for change, words in (
        ({"speed_m_s": 0.5}, "1 to 40 m/s"),
        ({"down_deg": 90.0}, "2 to 80 degrees"),
        ({"tilt_deg": 1.0}, "2 to 70 degrees"),
        ({"diameter_m": math.nan}, "0.03 to 0.12 m across"),
        ({"thickness_m": 0.05}, "0.002 to 0.015 m thick"),
        ({"spin_hz": -1.0}, "0 to 20 times a second"),
    ):
        with pytest.raises(ValueError, match=words):
            replace(PAGE, **change)


def test_the_six_checks_hold():
    found = {r.key: r for r in results("stoneskip")}
    assert list(found) == ["valley", "magic", "spin", "carry", "hop", "brake"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, True, True, True]
    assert f"{found['valley'].expected:.2f}" == "3.13" and f"{found['valley'].measured:.2f}" == "3.10"
    assert found["magic"].expected == 2.6 and f"{found['magic'].measured:.2f}" == "3.22"
    assert f"{100 * found['magic'].deviation:.0f}" == "24"
    assert f"{found['spin'].measured:.1f}" == "39.5"
    assert f"{found['carry'].expected:.3f}" == "0.973"
    assert f"{found['hop'].expected:.2f}" == "2.45" and f"{found['brake'].expected:.2f}" == "1.22"
    # The lift the first touch gives, in the words of the last case: down and up again, and the weight meanwhile.
    touch = _thrown(PAGE)[0].touches[0]
    assert f"{touch.down_m_s:.2f}" == "2.08" and f"{touch.up_m_s:.2f}" == "1.13"
    assert f"{engine.G * touch.lasts_s:.2f}" == "0.13"
