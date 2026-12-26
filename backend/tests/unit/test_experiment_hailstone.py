"""The hailstone and the dent: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import hail_impact as engine
from staunlabor.domain.experiments import hailstone_figures

PAGE = engine.Hail()
#: The insurers' table 7.1: mm, g, m/s, J.
INSURERS = (
    (10, 0.5, 13.8, 0.04),
    (20, 3.6, 19.5, 0.7),
    (30, 12.3, 23.9, 3.5),
    (40, 29.2, 27.5, 11.1),
    (50, 56.9, 30.8, 27.0),
)
#: The five shots at the 3 mm sheet that Shi and others list: m/s, J, mm of dent.
SHOTS = (
    (46.88, 64.84, 0.480),
    (51.49, 78.22, 0.608),
    (50.35, 76.06, 0.598),
    (54.46, 88.96, 0.664),
    (44.45, 59.27, 0.483),
)
#: What the National Severe Storms Laboratory expects of hail 1 to 1.75 inches wide: miles an hour.
LABORATORY_MPH = (25, 40)
INCH_CM = 2.54
MILE_KM = 1.609344


def stone(width_cm: float, drag: float = 0.5) -> engine.Stone:
    return hailstone_figures(engine.Hail(width_cm, 1.0, drag)).stone


def km_h(width_cm: float, drag: float = 0.5) -> str:
    return f"{3.6 * stone(width_cm, drag).speed_ms:.0f}"


def test_the_page_starts_with_a_stone_twice_as_wide_as_the_other():
    assert (PAGE.stone_cm, PAGE.other_cm, PAGE.drag) == (6.0, 3.0, 0.5)
    f = hailstone_figures(PAGE)
    assert (f.stone, f.other) == (stone(6), stone(3))
    assert [f.times_wide, f.times_mass, f.times_speed, f.times_energy] == pytest.approx([2, 8, math.sqrt(2), 16])


def test_the_stones_are_the_building_insurers():
    for mm, grams, speed, joules in INSURERS:
        s = stone(mm / 10)
        assert s.mass_g == pytest.approx(grams, abs=0.0501)
        assert s.speed_ms == pytest.approx(speed, abs=0.0501)
        assert s.energy_j == pytest.approx(joules, abs=0.0501 if joules > 0.1 else 0.00501)


def test_the_air_carries_the_weight_at_that_speed():
    for width_cm, drag in ((1, 0.4), (3, 0.5), (8, 2)):
        s = stone(width_cm, drag)
        push = 0.5 * engine.AIR_KG_M3 * drag * math.pi * (width_cm / 200) ** 2 * s.speed_ms**2
        assert push == pytest.approx(s.mass_g / 1000 * engine.G, rel=1e-12)


def test_the_figures_of_the_two_stones_the_page_names():
    small, large = stone(3), stone(6)
    assert (km_h(3), km_h(6)) == ("86", "121")
    assert f"{small.mass_g:.0f} {large.mass_g:.0f}" == "12 98"
    assert f"{small.energy_j:.1f} {large.energy_j:.0f} {8 * small.energy_j:.0f}" == "3.5 56 28"
    assert f"{large.momentum_ns / small.momentum_ns:.0f}" == "11"
    assert f"{small.nearly_m:.0f} {large.nearly_m:.0f}" == "114 227"
    assert f"{small.dent_mm:.2f} {large.dent_mm:.2f} {large.dent_mm / small.dent_mm:.0f}" == "0.03 0.44 15"


def test_four_times_the_width_gives_twice_the_speed_at_any_drag():
    for drag in (0.4, 0.5, 1.3, 2.0):
        assert stone(8, drag).speed_ms == pytest.approx(2 * stone(2, drag).speed_ms)
        assert hailstone_figures(engine.Hail(6.0, 3.0, drag)).times_energy == pytest.approx(16)


def test_the_run_up_is_the_one_a_fall_in_small_steps_takes():
    end = stone(3).speed_ms
    speed = fallen = 0.0
    step = 1e-4
    while speed < engine.NEARLY * end:
        half = speed + 0.5 * step * engine.G * (1 - (speed / end) ** 2)
        speed += step * engine.G * (1 - (half / end) ** 2)
        fallen += step * half
    assert fallen == pytest.approx(stone(3).nearly_m, rel=1e-3)


def test_the_dent_takes_up_its_share_of_the_energy():
    for joules, speed in ((0.05, 14), (3.5, 24), (56, 34), (177, 39)):
        deep = engine.dent_mm(joules, speed) / 1000
        flow = engine.YIELD_PA * (1 + (2.09 * (speed / 0.003) ** 0.45 / 6700) ** 0.25)
        work = math.pi * flow * 0.003 * (0.3499 * deep**2 + 0.9422 * 0.003 * deep)
        assert work == pytest.approx(0.0655 * joules, rel=1e-12)


def test_the_dent_meets_the_five_listed_shots_to_5_per_cent():
    for speed, joules, deep in SHOTS:
        assert engine.dent_mm(joules, speed) == pytest.approx(deep, rel=0.05)
    energies = [joules for _, joules, _ in SHOTS]
    assert f"{min(energies):.0f} {max(energies):.0f}" == "59 89"
    # The widths of falling stones that bring as much; and every shot was faster than its ball falls.
    widths = [6 * (joules / stone(6).energy_j) ** 0.25 for joules in (min(energies), max(energies))]
    assert [f"{width:.1f}" for width in widths] == ["6.1", "6.7"]
    assert min(speed for speed, _, _ in SHOTS) > stone(5.08).speed_ms


def test_the_laboratory_expects_real_hail_to_fall_more_slowly():
    assert [f"{inches * INCH_CM:.1f}" for inches in (1, 1.75)] == ["2.5", "4.4"]
    assert [f"{miles * MILE_KM:.0f}" for miles in LABORATORY_MPH] == ["40", "64"]
    assert (km_h(2.5), km_h(4.4), km_h(4.4, 1.3)) == ("78", "104", "64")


def test_the_dent_grows_a_little_less_than_the_energy():
    widths = [k / 2 for k in range(2, 17)]
    shares = [stone(width).dent_mm / stone(width).energy_j for width in widths]
    assert shares == sorted(shares, reverse=True)


def test_the_wider_stone_is_compared_with_the_narrower_whichever_is_the_readers():
    one, two = hailstone_figures(engine.Hail(3.0, 6.0)), hailstone_figures(PAGE)
    assert (one.times_wide, one.times_mass, one.times_energy) == (two.times_wide, two.times_mass, two.times_energy)
    same = hailstone_figures(engine.Hail(5.0, 5.0))
    assert (same.times_wide, same.times_mass, same.times_speed, same.times_energy) == (1, 1, 1, 1)


def test_the_checks_hold():
    found = {result.key: result for result in results("hailstone")}
    assert list(found) == ["speed", "energy", "federal", "dent", "sixteen", "fall"]
    assert all(result.deviation <= result.tolerance for result in found.values())
    assert (
        f"{found['speed'].measured:.2f} {found['energy'].measured:.1f} {found['federal'].measured:.1f}"
        == "27.54 27.0 70.1"
    )
    assert f"{found['fall'].measured:.0f} {stone(6).speed_ms:.1f} {math.atanh(0.99):.2f}" == "227 33.7 2.65"
    assert f"{stone(5).mass_g:.1f} {stone(5).speed_ms:.1f}" == "56.9 30.8"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"stone_cm": 0.9}, "1 to 8 cm"),
        ({"stone_cm": 8.1}, "1 to 8 cm"),
        ({"other_cm": math.nan}, "1 to 8 cm"),
        ({"drag": 0.3}, "0.4 to 2"),
        ({"drag": 2.1}, "0.4 to 2"),
    ],
)
def test_what_the_engine_refuses(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_stone_without_energy_leaves_no_dent_to_reckon():
    with pytest.raises(ValueError, match="some energy"):
        engine.dent_mm(0.0, 30.0)
    with pytest.raises(ValueError, match="some energy"):
        engine.dent_mm(1.0, 0.0)
