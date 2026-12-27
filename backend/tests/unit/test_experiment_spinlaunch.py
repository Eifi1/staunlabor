"""The sling into space against what its page says.

Every figure in the page's catalogue sentences is asserted here: the page's sling of 45 m at 2.1 km/s, its turns, the
load's weight, the arm in carbon fibre, a composite and steel; that the arm's length drops out and what twice the speed
costs; how high the load flies with the air and without, at 35 degrees and straight up, small and wide; what an orbit
would still take; the tapered arm against its own strength, piece by piece; the flight against a finer step; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.spinlaunch import CASES
from staunlabor.domain.experiments import spin_launch as engine

pytestmark = pytest.mark.unit

PAGE = engine.Sling()


def of(sling: engine.Sling = PAGE, **changes: float | str) -> engine.SpinlaunchFigures:
    s = replace(sling, **changes)
    return engine.figures(s, engine.fly(s, True), engine.fly(s, False))


def km(metres: float) -> str:
    return f"{metres / 1000:.0f}"


def test_an_arm_of_45_m_turns_seven_times_a_second_and_its_load_weighs_ten_thousandfold():
    assert (PAGE.speed_m_s, PAGE.arm_m, PAGE.mass_kg, PAGE.width_m, PAGE.angle_deg) == (2100, 45, 11_200, 1, 35)
    f = of()
    assert f"{f.turns_s:.1f}" == "7.4"
    # About 450 turns a minute, as the company has it for its machine of 100 m; thousands on the one of 12 m.
    assert f"{f.turns_s * 60:.0f}" == "446"
    assert f"{of(arm_m=6.0).turns_s * 60:.0f}" == "3342"
    assert f"{f.load_g:.0f}" == "9993"
    # The pull of 11.2 t there is the weight of 112,000 tonnes.
    assert f"{f.pull_n / engine.G0 / 1e6:.0f}" == "112"


def test_the_arm_weighs_five_loads_in_carbon_fibre_and_millions_in_steel():
    f = of()
    assert (PAGE.material, PAGE.safety) == ("carbon", 2.0)
    assert (f"{f.arm_loads:.1f}", f"{f.arm_kg / 1000:.0f}", f"{f.hub:.1f}") == ("5.0", "56", "3.1")
    assert f"{of(material='composite').arm_loads:.0f}" == "1157"
    assert f"{of(material='steel').arm_loads / 1e6:.1f}" == "17.5"
    assert f"{f.limit_m_s:.0f}" == "1978"
    assert f"{of(material='steel').limit_m_s:.0f}" == "547"
    # An arm as thick all along cannot hold at this speed, however thick.
    assert f.share > 1 and f.even_loads is None
    # With no margin at all it could: 2.6 loads against 1.7.
    bare = of(safety=1.0)
    assert (f"{bare.even_loads:.1f}", f"{bare.arm_loads:.1f}") == ("2.6", "1.7")


def test_the_length_of_the_arm_does_not_matter_to_its_mass_but_the_speed_does():
    short, long = of(), of(arm_m=90.0)
    assert long.arm_loads == short.arm_loads and long.hub == short.hub
    assert math.isclose(long.turns_s, short.turns_s / 2) and math.isclose(long.load_g, short.load_g / 2)
    assert (f"{long.turns_s:.1f}", f"{long.load_g:.0f}") == ("3.7", "4997")
    assert f"{of(speed_m_s=4200.0).arm_loads:.0f}" == "342"


def test_the_tapered_arm_is_strained_alike_everywhere():
    # Piece by piece from the tip in, each holding the load and all that is farther out.
    strength, density = engine.MATERIALS["carbon"]
    stress, turning, n = strength / 2, PAGE.speed_m_s / PAGE.arm_m, 20_000
    dr = PAGE.arm_m / n
    pull = PAGE.mass_kg * PAGE.speed_m_s**2 / PAGE.arm_m
    tip, mass = pull / stress, 0.0
    for k in range(n):
        r = PAGE.arm_m - (k + 0.5) * dr
        piece = density * pull / stress * dr
        mass += piece
        pull += piece * turning**2 * r
    f = of()
    assert mass == pytest.approx(f.arm_kg, rel=1e-3)
    assert pull / stress / tip == pytest.approx(f.hub, rel=1e-3)
    assert engine.thickness(1.0, f.share) == 1.0


def test_at_35_degrees_the_load_stays_below_space_and_straight_up_it_gets_there():
    f = of()
    assert (km(f.top_m), km(f.free_top_m), km(f.along_m), f"{f.lasts_s / 60:.0f}") == ("66", "78", "372", "4")
    assert not f.in_space and engine.SPACE_M == 100_000
    up = of(angle_deg=90.0)
    assert (km(up.top_m), km(up.free_top_m)) == ("211", "233") and up.in_space
    assert abs(up.along_m) < 1e-3
    # From 45 degrees on it gets there.
    assert not of(angle_deg=44.0).in_space and of(angle_deg=45.0).in_space


def test_small_and_light_the_air_stops_it_sooner():
    small = {"mass_kg": 100.0, "width_m": 0.3}
    assert km(of(**small).top_m) == "20"
    # Even straight up it stays below space.
    assert km(of(angle_deg=90.0, **small).top_m) == "91"
    # Twice the section, or twice the assumed drag coefficient of 0.15, costs ten kilometres.
    assert engine.DRAG == 0.15
    assert km(of(width_m=math.sqrt(2)).top_m) == "57"


def test_the_throw_gives_a_quarter_of_an_orbit_s_speed_and_seven_hundredths_of_its_energy():
    f = of()
    assert engine.ORBIT_M_S == 7800
    assert (f"{100 * f.orbit_speed:.0f}", f"{100 * f.orbit_energy:.0f}") == ("27", "7")
    assert f"{f.energy_j_kg / 1e6:.1f}" == "2.2"
    # What the page calls 7.8 km/s is the speed of a circle at the ground, to a hundredth or two.
    assert math.sqrt(engine.EARTH_M3_S2 / engine.EARTH_M) == pytest.approx(engine.ORBIT_M_S, rel=0.02)
    # No setting reaches it, so every throw comes back to the ground.
    assert engine.BOUNDS["speed_m_s"][1] < engine.ORBIT_M_S


def test_the_step_is_fine_enough(monkeypatch):
    coarse = {angle: of(angle_deg=angle) for angle in (20.0, 35.0, 90.0)}
    monkeypatch.setattr(engine, "STEP_S", 0.1)
    monkeypatch.setattr(engine, "SHARE", 0.02)
    for angle, rough in coarse.items():
        fine = of(angle_deg=angle)
        assert rough.top_m == pytest.approx(fine.top_m, rel=1e-5)
        assert rough.along_m == pytest.approx(fine.along_m, rel=1e-3, abs=1.0)
        assert rough.lasts_s == pytest.approx(fine.lasts_s, rel=1e-3)


@pytest.mark.parametrize("angle", [20.0, 90.0])
@pytest.mark.parametrize("speed", [300.0, 6000.0])
@pytest.mark.parametrize(("mass", "width"), [(100.0, 1.5), (20_000.0, 0.3)])
def test_every_corner_of_the_settings_flies_and_lands(angle, speed, mass, width):
    s = engine.Sling(speed_m_s=speed, arm_m=5.0, material="steel", safety=4.0, mass_kg=mass, width_m=width)
    s = replace(s, angle_deg=angle)
    flight, free = engine.fly(s, True), engine.fly(s, False)
    f = engine.figures(s, flight, free)
    assert 0 < f.top_m < f.free_top_m
    assert flight.height_m[-1] == 0.0 and max(flight.height_m) <= f.top_m * (1 + 1e-9)
    assert all(math.isfinite(v) for v in (f.arm_loads, f.arm_kg, f.hub, f.lasts_s))
    assert len(free.time_s) < 5000


@pytest.mark.parametrize("name", list(engine.BOUNDS))
def test_it_refuses_what_lies_outside_its_bounds(name):
    low, high = engine.BOUNDS[name]
    for value in (low - 0.01, high + 0.01, math.nan):
        with pytest.raises(ValueError, match=name):
            replace(PAGE, **{name: value})


def test_it_refuses_an_unknown_material():
    with pytest.raises(ValueError, match="steel, composite, spectra, carbon"):
        engine.Sling(material="hemp")


def test_the_checks_hold_and_say_what_the_sources_say():
    found = {r.key: r for r in results("spinlaunch")}
    assert list(found) == ["weight", "pull", "limit", "arm", "upwards", "ellipse"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [key for key, r in found.items() if r.derived] == ["ellipse"]
    assert f"{found['weight'].measured:.0f}" == "15989"
    assert f"{found['limit'].measured:.0f}" == "1830"
    assert f"{found['arm'].expected:.2f}" == "6.79"
    assert km(found["upwards"].measured) == "164"
    assert f"{found['ellipse'].expected / 1000:.1f}" == "78.5"


def test_the_company_s_figures_on_the_page_stand_in_the_quotes():
    quotes = " ".join(source.quote for case in CASES for source in case.sources)
    for said in (
        "108 ft (33 m) in diameter",
        "first 10 test flights reached as much as 30,000 feet (9,100 m)",
        "roughly 200,000 ft (60 km)",
        "approximately 10,000 g",
        "about 450 on a 100m system",
        "as long as an hour",
        "launch angle of 35º",
        "radius of 45m",
    ):
        assert said in quotes
