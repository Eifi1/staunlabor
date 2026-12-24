"""Work laid by (``archery_bow.py``): the figures its page, its checks and its docs
state, the three curves against the energies their sources give, the arrow against
the ones that were timed, and what the engine refuses."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import product

import pytest

from staunlabor.domain.checks import bow as checks
from staunlabor.domain.experiments import archery_bow as e

PAGE = e.Setup()


def _of(**change: float | str) -> e.ShotFigures:
    return e.figures(replace(PAGE, **change))  # type: ignore[arg-type]


def _fullness(bow: str) -> float:
    """The stored energy as a share of greatest force times draw."""
    return e.stored_j(e.Setup(bow, 100.0, 1.0)) / 100


def test_the_page_starts_with_a_recurve_that_gives_back_in_13_ms_what_took_a_second() -> None:
    f = e.figures(PAGE)
    assert e.DRAW_S == 1
    assert round(PAGE.force_n / 9.80665) == 17
    assert round(f.stored_j) == 48
    assert round(f.arrow_j) == 37
    assert round(100 * f.share) == 78
    assert round(f.speed) == 61
    assert round(1000 * f.push_s) == 13
    assert round(f.arm_w) == 48
    assert round(f.string_w, -2) == 3600
    assert round(f.gain) == 76
    assert round(f.range_m) == 231
    assert round(f.flight_s, 1) == 7.6
    # Without air it would be v²/g.
    assert round(f.speed**2 / 9.80665) == 376


def test_the_javelin_has_nine_times_the_energy_and_half_the_speed() -> None:
    f = e.figures(PAGE)
    thrown = e.JAVELIN_KG * e.JAVELIN_MS**2 / 2
    assert round(thrown) == 353
    assert 9 < thrown / f.arrow_j < 10
    assert e.JAVELIN_KG / PAGE.arrow_kg == pytest.approx(40)
    assert round(f.speed / e.JAVELIN_MS, 1) == 2.0
    assert round(e.JAVELIN_MS, 1) == 29.7
    assert round(e.JAVELIN_M) == 90
    assert f.range_m > 2.5 * e.JAVELIN_M
    # The bow with the javelin's 800 g on its string: slower than the hand by far.
    spear = _of(arrow_kg=e.JAVELIN_KG)
    assert round(spear.speed) == 11
    assert round(100 * spear.share) == 99


def test_the_three_bows_of_the_same_force_and_draw() -> None:
    long, compound = _of(bow="longbow"), _of(bow="compound")
    assert (round(long.stored_j), round(long.speed), round(long.range_m)) == (42, 57, 212)
    assert (round(compound.stored_j), round(compound.speed), round(compound.range_m)) == (60, 69, 272)
    assert round(compound.hold_n) == 60
    assert long.hold_n == _of().hold_n == PAGE.force_n


def test_a_light_arrow_is_faster_and_leaves_more_in_the_bow() -> None:
    light, heavy = _of(arrow_kg=0.01), _of(arrow_kg=0.04)
    assert (round(light.speed), round(100 * light.share), round(light.range_m)) == (78, 63, 217)
    assert (round(heavy.speed), round(100 * heavy.share), round(heavy.range_m)) == (46, 87, 178)
    assert round(100 * (1 - light.share)) == 37


def test_the_curves_hold_the_energy_their_sources_give() -> None:
    # Kooi's KL bow: q = 0.407 counts the draw from the grip, the string at rest stands at 0.214 of it.
    assert _fullness("longbow") == pytest.approx(0.407 / (1 - 0.214), rel=0.002)
    # Tuijn and Kooi's bows: energy over force times draw is 0.55 to 0.60; the Greenhorn is the one drawn.
    measured = [42.6 / (170.5 * 0.430), 50.3 / (178 * 0.509), 45.6 / (178 * 0.440), 33.2 / (130 * 0.429)]
    assert min(measured) < _fullness("recurve") < max(measured)
    assert _fullness("recurve") == pytest.approx(measured[3], rel=0.025)
    # Meyer's: 71.0 ± 0.5 J given back, 200 N at most, 0.480 m; it holds 65 % less at full draw.
    assert e.stored_j(e.Setup("compound", 200.0, 0.48)) == pytest.approx(71.0, abs=0.5)
    assert 1 - e.BOWS["compound"].shape[-1] == pytest.approx(0.65, abs=0.01)
    assert [round(100 * _fullness(b)) for b in e.BOWS] == [52, 58, 74]


def test_the_virtual_masses_are_the_sources() -> None:
    # The KL bow: twice 0.0769 limb masses of 0.13 kg get 0.765 of the energy.
    arrow = 2 * 0.0769 * 0.13
    assert arrow * (1 / 0.765 - 1) == pytest.approx(e.BOWS["longbow"].virtual_kg, abs=0.0001)
    assert [round(1000 * b.virtual_kg, 1) for b in e.BOWS.values()] == [6.1, 5.8, 5.0]
    # Meyer's arrow: 74.5 ± 0.2 m/s, the datum his 5 g come from.
    assert e.speed_ms(e.Setup("compound", 200.0, 0.48, 0.02062)) == pytest.approx(74.5, abs=0.3)
    # Kooi's lightest arrow, 10 g, gets 0.505; a fixed virtual mass promises it too much, and the page says so.
    light = e.figures(e.Setup("longbow", 275.0, 0.559, 0.01)).share
    assert round(100 * light) == 62
    assert light > 0.505


def test_the_string_gives_all_it_took_and_the_time_is_newtons() -> None:
    way = e.push(PAGE)
    assert len(way) == e.SLICES + 1
    assert way[-1].drawn == 0
    assert way[-1].speed == e.speed_ms(PAGE)
    # Mass times gain in speed over the time is the force in the middle of the slice.
    moved = PAGE.arrow_kg + e.BOWS[PAGE.bow].virtual_kg
    for a, b in zip(way[40:-10:20], way[41:-9:20], strict=False):
        push = moved * (b.speed - a.speed) / (b.t - a.t)
        assert push == pytest.approx(e.force_n(PAGE, (a.drawn + b.drawn) / 2), rel=1e-3)


def test_the_flight_keeps_to_the_parabola_without_much_air() -> None:
    # An arrow so heavy that the air hardly slows it flies v²/g, in √2·v/g seconds.
    flight = e.fly(50.0, 1000.0)
    assert flight.places[-1][0] == pytest.approx(2500 / 9.80665, rel=1e-3)
    assert flight.time_s == pytest.approx(math.sqrt(2) * 50 / 9.80665, rel=1e-3)
    # And one that hardly rises keeps to v·e^(−κs) over its first metres.
    first = e.fly(74.5, e.SAMPLE_KG)
    (x, y), (x2, y2) = first.places[5], first.places[6]
    here = math.hypot(x2 - x, y2 - y) / e.FLIGHT_STEP_S
    way = (math.hypot(x, y) + math.hypot(x2, y2)) / 2
    fallen = 9.80665 * math.sin(math.radians(45)) * way / 74.5
    assert here == pytest.approx(74.5 * math.exp(-e.SAMPLE_DECAY * way) - fallen, abs=0.05)


def test_every_corner_of_the_sliders_gives_a_shot() -> None:
    ranges = []
    for bow, force, draw, arrow in product(e.BOWS, (60.0, 300.0), (0.3, 0.6), (0.01, 0.06)):
        f = e.figures(e.Setup(bow, force, draw, arrow))
        assert 0 < f.share < 1
        assert 0.005 < f.push_s < 0.05
        ranges.append(f.range_m)
    # Both of the page's status lines occur: short of the javelin and past it.
    assert min(ranges) < e.JAVELIN_M < max(ranges) < 400


def test_the_checks_hold() -> None:
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    values = {c.key: c.measured() for c in checks.CASES}
    assert round(values["stored"], 1) == 32.5
    assert round(values["speed"], 1) == 52.2
    assert round(values["share"], 1) == 88.9
    assert round(values["time"], 1) == 14.4
    assert round(values["heavy"], 1) == 86.8


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"bow": "crossbow"}, "longbow"),
        ({"force_n": 9.0}, "newtons"),
        ({"force_n": math.nan}, "newtons"),
        ({"draw_m": 1.1}, "metre"),
        ({"arrow_kg": 0.0}, "gram"),
    ],
)
def test_it_refuses_what_is_no_bow(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        _of(**change)


def test_it_refuses_a_string_drawn_too_far_and_a_flight_without_speed() -> None:
    with pytest.raises(ValueError, match="between naught"):
        e.force_n(PAGE, 1.01)
    with pytest.raises(ValueError, match="a speed"):
        e.fly(0.0, 0.02)
