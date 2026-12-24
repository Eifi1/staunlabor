"""The particle that goes through the earth: every figure the page's words state, the laws behind them, and what the engine
refuses."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.neutrino import CASES
from staunlabor.domain.experiments import neutrino_detector as engine

PAGE = engine.Setup()
TENTH = 0.05
AU_LY = 1.495978707e13 / engine.LIGHT_YEAR_CM


def run(hours: int, seed: int = engine.EXHIBIT_SEED, setup: engine.Setup = PAGE) -> list[int]:
    due = engine.figures(setup).per_day / 24
    return [engine.hits(due, seed, hour) for hour in range(hours)]


def test_sixty_five_thousand_million_come_a_second() -> None:
    assert engine.sun_flux() == pytest.approx(6.5e10, rel=0.001)
    assert engine.SUNLIGHT_W_M2 == 1361
    assert pytest.approx(26.73, abs=0.005) == engine.HELIUM_MEV
    assert pytest.approx(0.59, abs=0.005) == engine.NEUTRINO_MEV


def test_the_flux_is_two_neutrinos_for_every_helium_nucleus_the_light_pays_for() -> None:
    light = engine.SUNLIGHT_W_M2 / 1e4 / engine.MEV_J
    assert engine.sun_flux() == pytest.approx(2 * light / (engine.HELIUM_MEV - engine.NEUTRINO_MEV))


def test_the_common_ones_give_an_electron_too_little_to_glow() -> None:
    most, mass = engine.PP_MOST_MEV, engine.ELECTRON_MEV
    assert most == pytest.approx(0.42, abs=0.005)
    given = 2 * most * most / (mass + 2 * most)
    assert given == pytest.approx(0.26, abs=0.005)
    # In water, by the index 1.33 of `cherenkov`, the light begins above it.
    assert given < mass * (1 / math.sqrt(1 - 1 / 1.33**2) - 1)


def test_nine_out_of_ten_are_common_and_one_in_12000_is_fast() -> None:
    assert engine.FLUX["common"] / engine.sun_flux() == pytest.approx(0.92, abs=0.03)
    assert engine.FLUX["fast"] == 5.25e6
    assert engine.sun_flux() / engine.FLUX["fast"] == pytest.approx(12_400, abs=50)


def test_an_electrons_target_is_6e_44_square_centimetres_for_the_fast_ones() -> None:
    assert engine.mean_electron_cm2("electron", 0.0) == pytest.approx(6e-44, rel=0.01)


def test_the_fast_ones_have_every_energy_up_to_16_mev_in_160_steps() -> None:
    points = engine.spectrum("fast")
    assert len(points) - 1 == 160
    assert max(energy for energy, _ in points) == pytest.approx(16)


def test_the_closed_sum_is_the_formula_added_up() -> None:
    """The page's ``dσ/dT``, summed over ``T`` from the least energy to the most, is the engine's closed form."""
    energy, least, mass = 10.0, 3.5, engine.ELECTRON_MEV
    couplings = {"electron": (0.960, 0.494), "other": (-0.040, -0.506)}
    top = 2 * energy * energy / (mass + 2 * energy)
    steps = 20_000
    for kind, (vector, axial) in couplings.items():
        total = 0.0
        for i in range(steps):
            t = least + (i + 0.5) * (top - least) / steps
            total += (
                (vector + axial) ** 2
                + (vector - axial) ** 2 * (1 - t / energy) ** 2
                - (vector * vector - axial * axial) * mass * t / energy**2
            ) * ((top - least) / steps)
        by_hand = engine.FERMI_MEV2**2 * mass / (2 * math.pi) * total * engine.HBARC_MEV_CM**2
        assert engine.electron_cm2(energy, kind, least) == pytest.approx(by_hand, rel=0.003)  # type: ignore[arg-type]


def test_the_couplings_of_the_legend() -> None:
    assert pytest.approx(0.511, abs=5e-4) == engine.ELECTRON_MEV
    assert pytest.approx(-0.040, abs=0.003) == engine.VECTOR
    assert pytest.approx(-0.506, abs=0.003) == engine.AXIAL


def test_the_tank_holds_7_5e33_electrons() -> None:
    electrons = PAGE.water_t * 1e6 / engine.WATER_G_MOL * engine.AVOGADRO * engine.WATER_ELECTRONS
    assert electrons == pytest.approx(7.5e33, rel=0.01)


def test_forty_four_hits_a_day_and_98_if_none_changed() -> None:
    shown = engine.figures(PAGE)
    assert round(shown.per_day) == 44
    assert round(shown.per_day_unchanged) == 98
    assert shown.kept == pytest.approx(0.45, abs=0.006)
    assert engine.SURVIVE == 0.34
    assert engine.figures(replace(PAGE, change="none")).per_day == pytest.approx(shown.per_day_unchanged)
    # What is left after the change is told of either tank.
    assert engine.figures(replace(PAGE, change="none")).kept == shown.kept
    assert shown.wait_h * shown.per_day == pytest.approx(24)


def test_what_is_left_is_what_stays_and_the_others_rarer_hits() -> None:
    least = PAGE.least_mev
    ratio = engine.mean_electron_cm2("other", least) / engine.mean_electron_cm2("electron", least)
    assert engine.figures(PAGE).kept == pytest.approx(0.34 + 0.66 * ratio)
    assert 1 / ratio == pytest.approx(6.3, abs=TENTH)


def test_twice_the_water_catches_twice_as_many() -> None:
    shown, twice = engine.figures(PAGE), engine.figures(replace(PAGE, water_t=2 * PAGE.water_t))
    assert twice.per_day == pytest.approx(2 * shown.per_day)
    assert twice.widest_deg == shown.widest_deg


def test_the_more_a_knock_must_give_the_fewer_count_and_the_straighter_they_fly() -> None:
    row = [engine.figures(replace(PAGE, least_mev=least)) for least in (0.0, 3.5, 5.0, 10.0, 14.0)]
    assert [f.per_day for f in row] == sorted((f.per_day for f in row), reverse=True)
    assert [f.widest_deg for f in row] == sorted((f.widest_deg for f in row), reverse=True)
    assert row[1].widest_deg == pytest.approx(25, abs=0.5)
    assert row[1].widest_deg < 25


def test_super_kamiokande_kept_22_a_day_and_saw_43_with_the_discarded() -> None:
    assert pytest.approx(22, abs=TENTH) == 65_443 / 2970
    seen = next(case for case in CASES if case.key == "seen")
    assert round(seen.expected()) == 43
    assert seen.expected() == pytest.approx(691.7 * 22.5 / 365.25, abs=0.005)
    assert seen.expected() == pytest.approx(42.6, abs=TENTH)


def test_lead_stops_half_of_the_common_ones_after_4_7_light_years() -> None:
    wall = engine.wall()
    assert wall.common_half_ly == pytest.approx(4.7, abs=TENTH)
    # The fast ones after 450 times the way to the sun.
    assert wall.fast_half_ly / AU_LY == pytest.approx(450, abs=5)


def test_of_all_that_cross_the_earths_middle_one_or_two_strike_a_second() -> None:
    assert engine.wall().earth_strikes == pytest.approx(1.4, abs=TENTH)


def test_the_first_run_of_thirty_days() -> None:
    counts = run(engine.MOST_HOURS)
    days = [sum(counts[at : at + 24]) for at in range(0, len(counts), 24)]
    assert len(days) == 30
    assert (min(days), max(days)) == (32, 58)
    assert (days[0], sum(days[:2]), sum(days)) == (58, 95, 1282)
    # The preview's hour, 15, is the first with eight.
    assert counts.index(8) == 15


def test_the_hours_scatter_as_poisson_says() -> None:
    due = engine.figures(PAGE).per_day / 24
    assert due == pytest.approx(1.8, abs=TENTH)
    assert math.exp(-due) == pytest.approx(1 / 6, abs=0.005)
    counts = [count for seed in range(20) for count in run(engine.MOST_HOURS, seed)]
    mean = sum(counts) / len(counts)
    assert mean == pytest.approx(due, rel=0.03)
    assert sum((c - mean) ** 2 for c in counts) / len(counts) == pytest.approx(due, rel=0.05)
    for k in range(5):
        chance = due**k / math.factorial(k) * math.exp(-due)
        assert counts.count(k) / len(counts) == pytest.approx(chance, abs=0.015)


def test_nothing_due_is_nothing_seen_and_a_hundred_due_are_about_a_hundred() -> None:
    assert {engine.hits(0.0, 7, hour) for hour in range(50)} == {0}
    many = [engine.hits(100.0, 7, hour) for hour in range(400)]
    assert sum(many) / 400 == pytest.approx(100, abs=2)


def test_both_sliders_ends_give_figures() -> None:
    for water in engine.WATER_T:
        for least in engine.LEAST_MEV:
            for change in engine.CHANGES:
                shown = engine.figures(engine.Setup(water, least, change))
                assert 0 < shown.per_day / 24 < 100
                assert 0 < shown.kept <= 1
                assert 0 < shown.widest_deg <= 90


@pytest.mark.parametrize(
    ("setup", "says"),
    [
        ({"water_t": 99.0}, "100 to 200,000 tonnes"),
        ({"water_t": 200_001.0}, "100 to 200,000 tonnes"),
        ({"water_t": math.nan}, "100 to 200,000 tonnes"),
        ({"least_mev": -0.1}, "naught to 14 MeV"),
        ({"least_mev": 14.1}, "naught to 14 MeV"),
        ({"change": "all"}, "change as measured"),
    ],
)
def test_a_tank_out_of_bounds_is_refused(setup: dict[str, object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        engine.figures(replace(PAGE, **setup))  # type: ignore[arg-type]


@pytest.mark.parametrize(
    ("per_hour", "seed", "hour", "says"),
    [
        (-1.0, 1, 0, "naught to 100 hits"),
        (101.0, 1, 0, "naught to 100 hits"),
        (math.nan, 1, 0, "naught to 100 hits"),
        (1.0, -1, 0, "32 bits"),
        (1.0, 2**32, 0, "32 bits"),
        (1.0, 1, -1, "720 hours"),
        (1.0, 1, 720, "720 hours"),
    ],
)
def test_an_hour_that_cannot_be_drawn_is_refused(per_hour: float, seed: int, hour: int, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        engine.hits(per_hour, seed, hour)


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:  # type: ignore[no-untyped-def]
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
    assert all(source.url.startswith("https://") for source in case.sources)


def test_the_target_lies_two_per_cent_above_the_table() -> None:
    target = next(case for case in CASES if case.key == "target")
    assert target.measured() / target.expected() == pytest.approx(1.02, abs=0.005)
