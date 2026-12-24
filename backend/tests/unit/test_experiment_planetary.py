"""Three gears in one hub: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: the page's 20, 20 and 60
teeth and four planets; the hub's 0.75, 1 and 1.33; the torque of a third and a
quarter the axle takes; the ring held, a quarter; the carrier held, a third
backwards; sun held, always between one and two; 80 places for the planets,
three of which do not stand evenly; the Sturmey-Archer SW's 20, 52, 16 and 15
and its 1.38; the planet as a rolling wheel, its middle at half its rim's speed; the
teeth in the gaps at every contact; the refusals; the six checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import planetary_figures, planetary_gear
from staunlabor.domain.experiments.planetary_gear import GEARS, Gear

pytestmark = pytest.mark.unit

PAGE = Gear()


def hub(name: str, **teeth: int) -> Gear:
    held, driver, output = GEARS[name]
    return Gear(**teeth, held=held, driver=driver, output=output)


def every_gear() -> list[Gear]:
    parts = planetary_gear.PARTS
    return [
        Gear(sun=s, planet=p, planets=n, held=h, driver=d, output=o)
        for s, p, n in ((20, 20, 4), (24, 16, 4), (20, 16, 3), (12, 30, 3), (40, 12, 8), (17, 15, 5), (13, 13, 2))
        for h in parts
        for d in parts
        for o in parts
        if h not in (d, o)
    ]


def test_the_page_s_gear_has_20_20_and_60_teeth_and_four_planets():
    assert (PAGE.sun, PAGE.planet, PAGE.planets) == (20, 20, 4)
    assert planetary_gear.ring_teeth(PAGE) == 60
    assert (PAGE.held, PAGE.driver, PAGE.output) == GEARS["low"]


def test_the_hub_s_three_gears_are_0_75_1_and_1_33():
    ratios = {name: planetary_figures(hub(name)).ratio for name in GEARS}
    assert ratios["low"] == pytest.approx(3 / 4, rel=1e-15)
    assert ratios["middle"] == 1.0
    assert ratios["high"] == pytest.approx(4 / 3, rel=1e-15)
    assert f"{ratios['high']:.2f}" == "1.33"
    # High and low are each other's inverse.
    assert ratios["low"] * ratios["high"] == pytest.approx(1, rel=1e-15)
    # In the middle gear the hub goes past the gearing, whose carrier turns idly along.
    assert planetary_figures(hub("middle")).carrier_turns == pytest.approx(0.75, rel=1e-15)
    assert planetary_figures(hub("middle")).hold == 0.0


def test_what_the_wheel_gains_in_torque_the_axle_holds():
    low, high = planetary_figures(hub("low")), planetary_figures(hub("high"))
    assert f"{low.torque:.2f}" == "1.33" and low.hold == pytest.approx(1 / 3, rel=1e-12)
    assert high.torque == pytest.approx(0.75, rel=1e-15) and high.hold == pytest.approx(-0.25, rel=1e-12)
    for g in every_gear():
        f = planetary_figures(g)
        # What goes in comes out, and the three torques sum to naught.
        assert f.torque * f.ratio == pytest.approx(1, rel=1e-12)
        assert 1 + f.hold - f.torque == pytest.approx(0, abs=1e-9)
        # The torques stand as Wikipedia's: as N_s to N_r to −(N_s + N_r).
        if g.driver != g.output:
            w = planetary_gear.weights(g)
            assert f.torque == pytest.approx(-w[g.output] / w[g.driver], rel=1e-12)
            assert f.hold == pytest.approx(w[g.held] / w[g.driver], rel=1e-9)


def test_the_same_gear_with_another_part_held_is_a_quarter_or_a_third_backwards():
    ring = planetary_figures(Gear(held="ring", driver="sun", output="carrier"))
    assert ring.ratio == pytest.approx(1 / 4, rel=1e-15) and ring.torque == pytest.approx(4, rel=1e-15)
    back = planetary_figures(Gear(held="carrier", driver="sun", output="ring"))
    assert back.ratio == pytest.approx(-1 / 3, rel=1e-15) and back.torque == pytest.approx(-3, rel=1e-15)
    # Held one after the other, the six ways that go through the gearing.
    ways = {
        (h, d): planetary_figures(Gear(held=h, driver=d, output=o)).ratio
        for h, d, o in (
            ("sun", "ring", "carrier"),
            ("sun", "carrier", "ring"),
            ("ring", "sun", "carrier"),
            ("ring", "carrier", "sun"),
            ("carrier", "sun", "ring"),
            ("carrier", "ring", "sun"),
        )
    }
    assert sorted(round(r, 9) for r in ways.values()) == [-3, -0.333333333, 0.25, 0.75, 1.333333333, 4]
    assert {way for way, r in ways.items() if r < 0} == {("carrier", "sun"), ("carrier", "ring")}


def test_the_speeds_satisfy_the_relation_for_every_gear():
    for g in every_gear():
        f = planetary_figures(g)
        lhs = g.sun * f.sun_turns + f.ring * f.ring_turns
        assert lhs == pytest.approx((g.sun + f.ring) * f.carrier_turns, abs=1e-9)
        turns = {"sun": f.sun_turns, "carrier": f.carrier_turns, "ring": f.ring_turns}
        assert turns[g.held] == 0 and turns[g.driver] == 1 and turns[g.output] == f.ratio
        # The planet's contacts, counted in teeth: with the sun and with the ring.
        assert f.spin * g.planet == pytest.approx(g.sun * (f.carrier_turns - f.sun_turns), abs=1e-9)
        assert f.spin * g.planet == pytest.approx(f.ring * (f.ring_turns - f.carrier_turns), abs=1e-9)


def test_with_the_sun_held_high_gear_lies_between_one_and_two():
    ratios = [
        planetary_figures(hub("high", sun=s, planet=p, planets=2)).ratio for s in range(12, 41) for p in range(12, 31)
    ]
    assert 1 < min(ratios) < max(ratios) < 2


def test_the_planet_rolls_its_far_rim_twice_as_fast_as_its_middle():
    """The trick: on the held sun the planet's middle moves with the carrier,
    radius 2, its far rim with the ring, radius 3 (the page's teeth)."""
    middle = PAGE.sun + PAGE.planet
    rim = planetary_gear.ring_teeth(PAGE)
    assert middle * 3 == rim * 2
    f = planetary_figures(hub("high"))
    assert f.ring_turns * rim == pytest.approx(2 * f.carrier_turns * middle, rel=1e-12)
    assert f.ratio == pytest.approx(2 * 2 / 3, rel=1e-12)


def test_the_teeth_s_places_80_for_the_page_even_for_four_planets_not_for_three():
    assert PAGE.sun + planetary_gear.ring_teeth(PAGE) == 80
    assert planetary_gear.even(PAGE) and planetary_gear.places(PAGE) == [0, 20, 40, 60]
    three = Gear(planets=3)
    assert not planetary_gear.even(three) and planetary_gear.places(three) == [0, 27, 53]
    assert planetary_gear.even(Gear(planets=5))
    # Five stand side by side, a sixth would touch.
    assert planetary_gear.most_planets(20, 20) == 5
    assert not planetary_gear.clear(Gear(planets=6)) and planetary_gear.clear(Gear(planets=5))
    # The gap by hand: centres 40·sin(36°) = 23.5 modules apart, tips 22 across.
    assert 40 * math.sin(math.pi / 5) > 22 > 40 * math.sin(math.pi / 6)


def test_every_pair_of_teeth_the_page_offers_has_room_for_three_planets():
    for s in range(12, 41):
        for p in range(12, 31):
            most = planetary_gear.most_planets(s, p)
            assert most >= 3
            assert all(planetary_gear.clear(Gear(sun=s, planet=p, planets=n)) for n in range(2, most + 1))


def test_a_real_hub_departs_from_the_rule_the_sw_with_15_instead_of_16():
    sw = hub("high", sun=20, planet=16, planets=3)
    f = planetary_figures(sw)
    assert f.ring == 52 and f.even
    assert f"{f.ratio:.2f}" == "1.38"
    assert f"{planetary_figures(hub('low', sun=20, planet=16, planets=3)).ratio:.2f}" == "0.72"
    # With 15 the rule would ask for a ring of 50: the real hub bends its teeth's form instead.
    assert planetary_gear.ring_teeth(Gear(sun=20, planet=15)) == 50


def test_a_tooth_stands_in_a_gap_at_every_contact_whatever_has_turned():
    """The teeth counted along each contact, from the angles alone: where the
    sun has a tooth the planet has a gap, and where the planet has one the ring."""
    full = 2 * math.pi

    def off_half(phase: float) -> float:
        return abs((phase % 1) - 0.5)

    for g in every_gear():
        ring = planetary_gear.ring_teeth(g)
        for turns in (0.0, 0.1234, 2.5, -1.7):
            a = planetary_gear.angles(g, turns)
            for place, wheel in zip(planetary_gear.places(g), a["planets"], strict=True):
                at = a["carrier"] + full * place / (g.sun + ring)
                on_sun = g.sun * (at - a["sun"]) / full
                on_planet = g.planet * (at + math.pi - wheel) / full
                # The contact runs the other way round on the outer wheel: the counts add.
                assert off_half(on_sun + on_planet) == pytest.approx(0, abs=1e-9)
                outer = g.planet * (at - wheel) / full
                on_ring = ring * (at - a["ring"]) / full
                assert off_half(outer - on_ring) == pytest.approx(0, abs=1e-9)


def test_the_angles_turn_as_the_speeds_say():
    for g in every_gear():
        v, f = planetary_gear.speeds(g), planetary_figures(g)
        a, b = planetary_gear.angles(g, 0.0), planetary_gear.angles(g, 1.0)
        for part in planetary_gear.PARTS:
            assert b[part] - a[part] == pytest.approx(2 * math.pi * v[part], abs=1e-9)
        wheel = b["planets"][1] - a["planets"][1]
        assert wheel == pytest.approx(2 * math.pi * (f.spin + f.carrier_turns), abs=1e-9)


def test_the_engine_refuses_what_no_gear_can_be():
    with pytest.raises(ValueError, match="the sun has 12 to 40"):
        Gear(sun=11)
    with pytest.raises(ValueError, match="a planet has 12 to 30"):
        Gear(planet=31)
    with pytest.raises(ValueError, match="the carrier has 2 to 8"):
        Gear(planets=1)
    with pytest.raises(ValueError, match="the sun has"):
        Gear(sun=20.0)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a part is"):
        Gear(held="axle")
    with pytest.raises(ValueError, match="neither drives"):
        Gear(held="ring")
    with pytest.raises(ValueError, match="turns are a number"):
        planetary_gear.angles(PAGE, math.inf)


def test_the_six_checks_hold():
    found = results("planetary")
    assert [r.key for r in found] == ["low", "high", "super_wide", "ring_held", "backwards", "axle"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["axle"]
    said = {r.key: f"{r.expected:.4f}" for r in found}
    assert said == {
        "low": "0.7500",
        "high": "1.3333",
        "super_wide": "1.3840",
        "ring_held": "0.3000",
        "backwards": "-0.4286",
        "axle": "0.3333",
    }
    assert f"{72 / 52:.4f}" == "1.3846"
