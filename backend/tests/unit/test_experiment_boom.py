"""The bang that flies along (``mach_cone.py``): every figure its page states, the closed
integrals against sums over thin layers, the edge of the cone against the circles of sound
it is made of, the bang that turns back up, the carpet and its edge, the sliders' ends, the
refusals and the checks."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import boom as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import mach_cone as boom
from staunlabor.domain.experiments.mach_cone import Flight, figures, footprint, heard_s, sound_m_s, trail_m

pytestmark = pytest.mark.unit

PAGE = Flight()
#: The page's three places along the way, m.
PLACES = (-25_000.0, 0.0, 25_000.0)
#: Maglieri and Plotkin, "Sonic Boom": the slowest flight heard on the ground, over real weather, Mach.
REAL_CUTOFF = (1.0, 1.3)


def layers(f: Flight, low: float, term, parts: int = 200_000) -> float:
    """``∫term(1/c²)dz`` from ``low`` to the aeroplane, by the middle of thin layers."""
    step = (f.height_m - low) / parts
    return step * sum(term(1 / sound_m_s(f.air, low + (i + 0.5) * step) ** 2) for i in range(parts))


def test_the_page_starts_as_concorde_at_the_end_of_its_cruise():
    s = figures(PAGE)
    assert (PAGE.mach, PAGE.height_m, PAGE.air) == (2.0, 18_000.0, "standard")
    assert f"{s.speed_m_s:.0f}" == "590" and f"{s.speed_m_s * 3.6:.0f}" == "2125"
    assert s.delay_s is not None and f"{s.delay_s:.1f}" == "49.7"
    assert s.trail_m is not None and f"{s.trail_m / 1000:.1f}" == "29.3"
    assert s.sent_m is not None and f"{s.sent_m / 1000:.1f}" == "11.1"
    assert s.carpet_m is not None and f"{s.carpet_m / 1000:.0f}" == "89"
    assert s.cone_deg == pytest.approx(30)
    # At the ground the edge stands steeper than at the aeroplane: 35.2 degrees.
    assert f"{math.degrees(math.asin(sound_m_s('standard', 0) / s.speed_m_s)):.1f}" == "35.2"


def test_the_air_is_the_standard_one():
    assert f"{sound_m_s('standard', 0):.1f}" == "340.3"
    assert f"{sound_m_s('standard', 11_000):.1f}" == "295.1"
    assert sound_m_s("standard", 20_000) == sound_m_s("standard", 11_000)
    assert boom.temperature_k("standard", 0) - 273.15 == pytest.approx(15)
    assert boom.temperature_k("standard", 11_000) - 273.15 == pytest.approx(-56.5)
    assert boom.temperature_k("even", 11_000) == boom.GROUND_K


def test_everyone_under_the_way_hears_it_each_at_a_time_of_their_own():
    times = [heard_s(PAGE, place) for place in PLACES]
    assert None not in times
    # The aeroplane's speed apart, and each the same 49.7 s after it was overhead.
    for place, time in zip(PLACES, times, strict=True):
        assert time - place / figures(PAGE).speed_m_s == pytest.approx(49.711, abs=1e-3)
    assert f"{times[1] - times[0]:.0f}" == "42"


def test_the_edge_is_where_all_the_circles_of_sound_arrive_together():
    f = Flight(height_m=10_000.0, air="even")
    s = figures(f)
    c = s.sound_m_s
    # Sent at x, over the ground point 0: the earliest arrival of all is the bang, from sent_m before it.
    arrival = {x: x / s.speed_m_s + math.hypot(x, f.height_m) / c for x in range(-20_000, 1)}
    first = min(arrival, key=lambda x: arrival[x])
    assert arrival[first] == pytest.approx(s.delay_s, abs=1e-6)
    assert -first == pytest.approx(s.sent_m, abs=1)
    # Straight: h/tan(30°) behind.
    assert s.trail_m == pytest.approx(10_000 * math.sqrt(3))


@pytest.mark.parametrize("f", [PAGE, Flight(1.2, 11_000.0), Flight(3.0, 3000.0), Flight(1.5, 20_000.0, "even")])
def test_the_closed_integrals_are_the_sums_over_thin_layers(f: Flight):
    s = figures(f)
    b = 1 / s.speed_m_s**2
    assert layers(f, 0, lambda a: math.sqrt(a - b)) == pytest.approx(s.delay_s, rel=1e-6)
    assert layers(f, 0, lambda a: 1 / math.sqrt(a - b)) / s.speed_m_s == pytest.approx(s.sent_m, rel=1e-6)
    middle = 0.4 * f.height_m
    assert layers(f, middle, lambda a: math.sqrt(a - b)) * s.speed_m_s == pytest.approx(trail_m(f, middle), rel=1e-6)
    beside, behind = footprint(f, 0.6)
    q = math.sin(0.6 * math.pi / 2) * math.sqrt(1 / sound_m_s(f.air, 0) ** 2 - b)
    assert q * layers(f, 0, lambda a: 1 / math.sqrt(a - b - q * q)) == pytest.approx(beside, rel=1e-6)
    late = layers(f, 0, lambda a: a / math.sqrt(a - b - q * q))
    along = layers(f, 0, lambda a: b * s.speed_m_s / math.sqrt(a - b - q * q))
    # Where that sound lands, the aeroplane has flown on for as long as it was under way.
    assert s.speed_m_s * late - along == pytest.approx(behind, rel=1e-6)


def test_a_little_faster_than_sound_is_not_enough():
    # From 11 km up the page's 1.15: the ground's 340.3 m/s over the 295.1 aloft.
    assert f"{boom.cutoff_mach(PAGE):.2f}" == "1.15"
    assert boom.cutoff_mach(PAGE) == boom.cutoff_mach(Flight(height_m=11_000.0))
    assert REAL_CUTOFF[0] < boom.cutoff_mach(PAGE) < REAL_CUTOFF[1]
    slow = figures(Flight(1.1, 11_000.0))
    assert slow.cone_deg is not None and slow.delay_s is None and slow.carpet_m is None
    assert slow.turn_m is not None and f"{slow.turn_m / 1000:.1f}" == "4.0"
    assert sound_m_s("standard", slow.turn_m) == pytest.approx(slow.speed_m_s)
    assert trail_m(Flight(1.1, 11_000.0), 3900) is None
    assert trail_m(Flight(1.1, 11_000.0), 4100) is not None
    assert heard_s(Flight(1.1, 11_000.0), 0) is None
    assert figures(Flight(1.16, 11_000.0)).delay_s is not None
    # In air as warm above as below the same Mach number is heard.
    assert figures(Flight(1.1, 11_000.0, "even")).delay_s is not None


def test_without_a_cone_there_is_no_bang():
    for mach, air in itertools.product((0.8, 1.0), boom.AIRS):
        s = figures(Flight(mach, 11_000.0, air))
        assert (s.cone_deg, s.turn_m, s.delay_s, s.trail_m, s.sent_m, s.carpet_m) == (None,) * 6
        assert trail_m(Flight(mach, 11_000.0, air), 5000) is None


def test_the_carpet_has_an_edge_because_the_air_is_cold_above():
    beside, behind = footprint(PAGE, 1)
    # The last sound that comes down, over thin layers: it has turned level just at the ground.
    level = 1 / sound_m_s("standard", 0) ** 2
    q = math.sqrt(level - 1 / figures(PAGE).speed_m_s ** 2)
    assert 2 * beside == figures(PAGE).carpet_m
    assert q * layers(PAGE, 0, lambda a: 1 / math.sqrt(a - level)) == pytest.approx(beside, rel=0.005)
    # At the edge the bang comes some 130 s after the aeroplane passed.
    assert f"{behind / figures(PAGE).speed_m_s:.0f}" == "130"
    assert footprint(PAGE, 0) == (0, pytest.approx(figures(PAGE).trail_m))
    even = Flight(air="even")
    assert figures(even).carpet_m is None
    assert footprint(even, boom.MOST_SHARE)[0] > 1_000_000
    assert f"{figures(even).delay_s:.1f}" == "45.8" and f"{figures(even).trail_m / 1000:.1f}" == "31.2"


def test_the_rule_of_thumb_is_met_at_one_speed_and_not_at_others():
    width = {m: figures(Flight(m, 15_240.0)).carpet_m for m in (1.5, 2.0, 3.0)}
    assert [f"{w / 1000:.0f}" for w in width.values()] == ["63", "81", "92"]
    assert round(50_000 * 0.3048) == 15_240
    assert f"{50 * 1.609344:.0f}" == "80"


def test_the_sliders_ends_give_finite_answers():
    machs = (boom.LEAST_MACH, 1.0, 1.001, 1.15, 1.16, boom.MOST_MACH)
    heights = (boom.LEAST_HEIGHT_M, 10_999.0, 11_000.0, 11_001.0, boom.MOST_HEIGHT_M)
    for mach, height, air in itertools.product(machs, heights, boom.AIRS):
        f = Flight(mach, height, air)
        s = figures(f)
        for value in vars(s).values():
            assert value is None or (math.isfinite(value) and value >= 0)
        assert (s.delay_s is not None) == boom.reaches(f)
        if boom.reaches(f):
            curve = [footprint(f, k / 40) for k in range(40)]
            assert curve == sorted(curve)
            assert trail_m(f, height) == pytest.approx(0, abs=1e-6)


def test_the_engine_refuses_flights_it_does_not_reckon():
    for mach in (0.7, 3.1, math.nan):
        with pytest.raises(ValueError, match=r"Mach 0\.8 to 3"):
            figures(Flight(mach=mach))
    for height in (2999.0, 20_001.0, math.nan):
        with pytest.raises(ValueError, match="3 to 20 km"):
            figures(Flight(height_m=height))
    with pytest.raises(ValueError, match="standard or even"):
        figures(Flight(air="warm"))  # type: ignore[arg-type]
    for z in (-1.0, 18_001.0, math.nan):
        with pytest.raises(ValueError, match="between the ground"):
            trail_m(PAGE, z)
    # The edge itself is there to ask for, except in even air, which has none.
    for flight, share in ((PAGE, -0.1), (PAGE, 1.1), (PAGE, math.nan), (Flight(air="even"), 1.0)):
        with pytest.raises(ValueError, match="share of the way"):
            footprint(flight, share)
    with pytest.raises(ValueError, match="no bang"):
        footprint(Flight(1.1), 0.5)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("boom")}
    assert list(found) == ["angle", "cutoff", "carpet", "rule", "even", "standard"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    assert f"{found['angle'].measured:.2f}" == "20.03"
    assert f"{found['cutoff'].measured:.3f}" == "1.153"
    assert f"{found['carpet'].measured:.1f}" == "89.0"
    assert f"{found['rule'].expected:.1f}" == "80.5" and f"{found['rule'].measured:.1f}" == "81.1"
    assert f"{found['even'].measured:.2f}" == "25.45"
    assert f"{found['standard'].expected:.2f}" == "49.71" and f"{found['standard'].measured:.2f}" == "49.71"
    # The temperature half way up the part that cools, in the words of the derived step.
    assert f"{252.4 - 273.15:.2f}" == "-20.75"
    assert boom.temperature_k("standard", 5500) == pytest.approx(252.4)
    assert len(checks.CASES) == 6
