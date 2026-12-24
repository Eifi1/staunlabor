"""Power kept in a wheel (``flywheel_store.py``): the figures its page, its checks
and its docs state, the ring's tension against a ring cut in two, the energy's
balance through a whole stop and start, and the refusals."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import flywheel as checks
from staunlabor.domain.experiments import flywheel_store as e

STEEL = e.Setup()
CARBON = replace(STEEL, material="carbon")
WH = 3600.0
#: "commercial systems built have much lower specific energy, for example 11 W·h/kg, or 40 kJ/kg" (Wikipedia,
#: "Flywheel energy storage").
BUILT_WH_KG = 11.0
#: Where annealed 304 begins to stretch for good, 30,000 psi (Wikipedia, "SAE 304 stainless steel").
SOFT_YIELD_PA = 30_000 * 6894.757


def test_the_page_starts_with_a_steel_ring_that_is_full_after_a_sixth_of_the_stop() -> None:
    f = e.figures(STEEL)
    assert round(f.train_j / 1e6, 1) == 11.1
    assert round(f.stored_j / 1e6, 1) == 1.6
    assert round(100 * f.taken) == 15
    assert f.strain == pytest.approx(0.5)
    assert (round(f.rpm, -2), round(f.burst_rpm)) == (4200, 5998)
    assert round(f.needed_kg) == 651
    assert round(f.back_kmh) == 14


def test_the_same_mass_of_carbon_takes_the_whole_stop() -> None:
    f = e.figures(CARBON)
    assert f.taken == 1.0
    assert round(100 * f.strain) == 26
    assert round(f.stored_j / 1e6, 1) == 10.3
    assert round(f.rim_m_s) == 453
    assert f.rim_m_s > 343.2  # faster than sound in air at 20 °C
    assert round(f.rpm, -2) == 10800
    assert round(f.back_kmh) == 35
    assert round(f.needed_kg) == 52
    assert round(e.ONE_WAY, 3) == 0.922
    assert round(f.length_m, 2) == 0.63


def test_a_kilogram_holds_half_of_strength_over_density_whatever_the_ring() -> None:
    held = {m: e.burst_j_kg(m) / 1000 for m in e.MATERIALS}
    assert {m: round(kj) for m, kj in held.items()} == {"steel": 32, "aluminium": 102, "maraging": 149, "carbon": 392}
    speeds = {m: round(math.sqrt(2000 * kj)) for m, kj in held.items()}
    assert speeds == {"steel": 251, "aluminium": 451, "maraging": 547, "carbon": 886}
    # Aluminium is hardly stronger than this steel, but weighs about a third; carbon holds twelve times as much.
    assert round(e.MATERIALS["aluminium"][0] / e.MATERIALS["steel"][0], 2) == 1.13
    assert round(e.MATERIALS["aluminium"][1] / e.MATERIALS["steel"][1], 2) == 0.35
    assert round(held["carbon"] / held["steel"]) == 12
    assert 3.1 < held["aluminium"] / held["steel"] < 3.3
    # The built system Wikipedia names, 11 Wh/kg or 40 kJ/kg: about a tenth of the carbon ring's most.
    assert round(BUILT_WH_KG * WH / 1000) == 40
    assert BUILT_WH_KG * WH / 1000 / held["carbon"] == pytest.approx(0.1, abs=0.005)
    assert round(held["carbon"] * 1000 / WH) == 109
    # Soft stainless steel stretches for good at 207 MPa, under half its strength and under the page's start.
    assert round(SOFT_YIELD_PA / 1e6) == 207
    assert STEEL.tension * e.MATERIALS["steel"][0] > SOFT_YIELD_PA
    for radius in (0.3, 0.7, 1.0):
        f = e.figures(replace(STEEL, radius_m=radius))
        assert f.stored_j == pytest.approx(e.figures(STEEL).stored_j)
        assert f.burst_rpm * radius == pytest.approx(e.figures(STEEL).burst_rpm * 0.4)


def test_half_a_ring_is_held_by_its_two_cut_ends() -> None:
    # Hand-made: the pull of every piece of half a ring, added up across the cut, is 2·σ·A.
    strength, density = e.MATERIALS["steel"]
    rim, radius, area, n = math.sqrt(strength / density), 0.4, 1e-4, 20_000
    pull = sum(
        density * area * radius * (math.pi / n) * rim**2 / radius * math.sin(math.pi * (i + 0.5) / n) for i in range(n)
    )
    assert pull / (2 * area) == pytest.approx(strength, rel=1e-6)
    # And at that rim speed a kilogram holds what the engine says.
    assert rim**2 / 2 == pytest.approx(e.burst_j_kg("steel"))


def test_tension_and_energy_fill_up_together() -> None:
    for tension in (0.1, 0.37, 1.0):
        f = e.figures(replace(STEEL, tension=tension))
        strength, density = e.MATERIALS["steel"]
        assert density * f.rim_m_s**2 / strength == pytest.approx(tension)
        assert f.strain == pytest.approx(tension)
    # At half its speed a wheel still holds a quarter.
    assert e.rim_speed(25.0, 1.0) == pytest.approx(e.rim_speed(100.0, 1.0) / 2)


def test_the_gyrobus_disc_runs_at_900_km_an_hour_and_bears_it_better_than_a_ring() -> None:
    rim = 3000 / e.rpm(1.0, 0.8)
    assert round(rim) == 251
    assert round(rim * 3.6, -2) == 900
    strength, density = e.MATERIALS["steel"]
    # A thin ring of the page's steel would be at its limit there; a disc holds v²/4 = K·σ/ρ a kilogram.
    assert round(density * rim**2 / strength, 2) == 1.0
    assert round(100 * density * rim**2 / 4 / e.DISC_SHAPE / strength) == 41
    assert round(100 * (e.DISC_SHAPE / e.RING_SHAPE - 1)) == 21


def test_a_wheel_is_for_minutes_not_for_days() -> None:
    # Mechanical bearings lose 20 to 50 % in two hours, magnetic ones in a vacuum 5 % a day.
    assert 1 - e.kept(30 / 3600, 0.5, 2) < 0.003
    assert (round(100 * e.kept(8, 0.5, 2)), round(100 * e.kept(8, 0.2, 2))) == (6, 41)
    assert round(100 * e.kept(24, 0.05, 24)) == 95
    for hours, lost, within in ((-1, 0.5, 2), (1, 1.0, 2), (1, 0.5, 0)):
        with pytest.raises(ValueError, match="share lost"):
            e.kept(hours, lost, within)


@pytest.mark.parametrize(
    "s", [STEEL, CARBON, replace(STEEL, tension=1.0, ring_kg=1000.0), replace(CARBON, train_t=400.0, speed_kmh=100.0)]
)
def test_no_energy_goes_missing_through_a_stop_and_a_start(s: e.Setup) -> None:
    f = e.figures(s)
    whole = e.round_s(s)
    before = e.moment(s, 0.0)
    assert (before.speed_m_s * 3.6, before.wheel_j) == (pytest.approx(s.speed_kmh), 0.0)
    way = 0.0
    for i in range(201):
        m = e.moment(s, whole * i / 200)
        assert m.moving_j + m.wheel_j + m.brakes_j + m.lost_j == pytest.approx(f.train_j)
        assert min(m.moving_j, m.wheel_j, m.brakes_j, m.lost_j) >= -1e-6 * f.train_j
        assert m.wheel_j <= f.stored_j * (1 + 1e-12)
        assert m.way_m >= way - 1e-9
        way = m.way_m
    standing = e.moment(s, s.speed_kmh / 3.6 + 1)
    assert standing.speed_m_s == 0.0
    assert standing.wheel_j == pytest.approx(f.stored_j)
    end = e.moment(s, whole)
    assert end.speed_m_s * 3.6 == pytest.approx(f.back_kmh)
    assert end.wheel_j == pytest.approx(0.0, abs=1e-6 * f.train_j)


def test_the_way_is_the_speed_added_up() -> None:
    dt, way = 0.001, 0.0
    for i in range(round(e.round_s(CARBON) / dt)):
        way += e.moment(CARBON, (i + 0.5) * dt).speed_m_s * dt
    assert way == pytest.approx(e.moment(CARBON, e.round_s(CARBON)).way_m, rel=1e-4)


def test_a_time_before_the_stop_is_refused() -> None:
    for t in (-0.1, math.nan):
        with pytest.raises(ValueError, match="from naught on"):
            e.moment(STEEL, t)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"material": "lead"}, "the ring is of one of"),
        ({"ring_kg": 9.0}, "the ring weighs"),
        ({"radius_m": 1.1}, "the ring's radius"),
        ({"tension": 1.01}, "the tension may reach"),
        ({"train_t": 401.0}, "the train weighs"),
        ({"speed_kmh": math.nan}, "the train runs"),
    ],
)
def test_a_setup_out_of_bounds_is_refused(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(STEEL, **change)


def test_every_check_holds_to_its_source() -> None:
    assert len(checks.CASES) == 6
    for case in checks.CASES:
        expected = case.expected()
        assert abs(case.measured() - expected) / expected <= case.tolerance, case.key
