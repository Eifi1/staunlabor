"""Junk that makes junk against what its page states.

Every figure in the page's catalogue sentences is asserted here: the piece of 0.68 kg with its 34 MJ; the band's air,
114 and 5.8 mg in a cubic kilometre; the 33 and 639 years a heavy fragment stays; the tipping numbers, 6197 at 600 km,
349 at 900 km and 997 without rocket stages; the ceiling of 1018 under it, the 598 and 3309 fragments after a thousand
years, the 72 years of the doubling; the single crash that leaves 11 more after a hundred years; the chance of a
collision; what the sources count in 1999 and 2025, against the model; and the refusals.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import debris_cascade as engine
from staunlabor.domain.experiments import spacejunk_figures

pytestmark = pytest.mark.unit

PAGE = engine.Shell()
IN_1999 = replace(PAGE, satellites=400)
#: Kessler and others 2010: 40 J per gram of the target break it up, a mass ratio of 1250 at 10 km/s; P-78 had 850 kg,
#: so 0.68 kg. A kilogram of TNT is 4.184 MJ by definition. Wikipedia, "Space debris": the mean impact speed is 10 km/s.
BREAKUP_J_KG = 40_000.0
IMPACT_M_S = 10_000.0
P78_KG = 850.0
TNT_J_KG = 4.184e6
#: Lewis and Kessler 2025: about 10,000 intact objects between 450 and 1020 km.
OBJECTS_2025 = 10_000


def test_the_page_starts_at_900_km_with_200_satellites_and_200_heavy_fragments_of_1999():
    assert engine.Shell(900.0, 200, 200.0, "all_1999") == PAGE
    assert (engine.BAND_KM, engine.YEARS, engine.CHANCE_YEARS) == (100.0, 1000.0, 10.0)
    assert engine.FLEETS["all_1999"] == engine.Objects(90.0, 125.0, 14.0, 53.0)
    assert engine.FLEETS["all_2025"].pieces * 2 == 224
    assert (engine.SPEED_M_S, engine.DRAG, engine.OVAL) == (7500.0, 2.2, 1.1)


def test_a_piece_of_0_68_kg_carries_34_megajoules_eight_kilos_of_tnt_and_breaks_850_kg_up():
    ratio = IMPACT_M_S**2 / 2 / BREAKUP_J_KG
    assert ratio == pytest.approx(1250)
    piece = P78_KG / ratio
    energy = piece * IMPACT_M_S**2 / 2
    assert f"{piece:.2f}" == "0.68"
    assert f"{energy / 1e6:.0f}" == "34"
    assert f"{energy / TNT_J_KG:.0f}" == "8"


def test_the_air_thins_from_114_to_5_8_milligrams_a_cubic_kilometre_and_a_fragment_stays_33_or_639_years():
    low, high = spacejunk_figures(replace(PAGE, altitude_km=600.0)), spacejunk_figures(PAGE)
    assert (f"{low.air_mg_km3:.0f}", f"{high.air_mg_km3:.1f}") == ("114", "5.8")
    assert (f"{low.lifetime_years:.0f}", f"{high.lifetime_years:.0f}") == ("33", "639")
    speed = math.sqrt(engine.MU / (engine.EARTH_M + 900e3))
    assert f"{speed / 1000:.1f}" == "7.4"


def test_the_air_keeps_the_table_s_rows_and_falls_all_the_way():
    for row, density in enumerate(engine.AIR_KG_M3):
        assert engine.air_kg_m3(500.0 + 50.0 * row) == pytest.approx(density, rel=1e-12)
    run = [engine.air_kg_m3(500.0 + km) for km in range(501)]
    assert all(b < a for a, b in itertools.pairwise(run))


def test_air_twice_as_dense_would_clear_twice_as_fast():
    objects = engine.FLEETS["all_1999"]
    a = engine.EARTH_M + 900e3
    sinking = a * 2 * engine.air_kg_m3(900.0) * 2.2 * math.sqrt(engine.MU / a) / 125
    assert engine.lifetime_s(900.0, objects) == pytest.approx(2 * 1.1 * 1e5 / sinking)


def test_the_tipping_number_is_6197_at_600_km_349_at_900_and_997_without_rocket_stages():
    assert math.ceil(engine.critical(600.0, "all_1999")) == 6197
    assert math.ceil(engine.critical(900.0, "all_1999")) == 349
    assert math.ceil(engine.critical(900.0, "payloads_1999")) == 997
    assert spacejunk_figures(replace(PAGE, satellites=348)).ceiling is not None
    assert spacejunk_figures(replace(PAGE, satellites=349)).ceiling is None


def test_a_piece_makes_just_one_more_at_the_tipping_number_whatever_the_height():
    for height in (500.0, 730.0, 900.0, 1000.0):
        for fleet, objects in engine.FLEETS.items():
            most = engine.critical(height, fleet)
            a = engine.EARTH_M + 1000 * height
            volume = 4 * math.pi * a * a * 1e5
            hits = objects.hit_m2 * 7500 * most / volume * engine.lifetime_s(height, objects)
            assert hits * objects.pieces == pytest.approx(1)
    assert spacejunk_figures(PAGE).offspring == pytest.approx(200 / engine.critical(900.0, "all_1999"))


def test_with_200_satellites_the_junk_settles_at_1018_but_after_a_thousand_years_there_are_598():
    f = spacejunk_figures(PAGE)
    assert f.ceiling is not None and f"{f.ceiling:.0f}" == "1018"
    assert f"{engine.fragments_after(PAGE, 1000.0):.0f}" == "598"
    # Thousands of years: after three thousand it still lacks more than a tenth of the way.
    now = PAGE
    for _ in range(3):
        now = replace(now, fragments=engine.fragments_after(now, 1000.0))
    assert (f.ceiling - now.fragments) / (f.ceiling - 200) > 0.1


def test_the_ceiling_does_not_ask_for_the_fragments_at_the_start():
    ceilings = {spacejunk_figures(replace(PAGE, fragments=v)).ceiling for v in (0.0, 200.0, 2000.0)}
    assert len(ceilings) == 1


def test_with_400_satellites_there_is_no_ceiling_3309_after_a_thousand_years_and_twice_as_many_after_72():
    f = spacejunk_figures(IN_1999)
    assert f.ceiling is None
    assert f"{engine.fragments_after(IN_1999, 1000.0):.0f}" == "3309"
    assert f.double_years is not None and f"{f.double_years:.0f}" == "72"
    assert engine.fragments_after(IN_1999, f.double_years) == pytest.approx(400)


def test_a_single_crash_adds_180_pieces_and_a_hundred_years_later_there_are_11_more_than_without():
    quiet = engine.Shell(600.0, 400, 200.0)
    crashed = replace(quiet, fragments=quiet.fragments + 2 * engine.FLEETS["all_1999"].pieces)
    assert crashed.fragments - quiet.fragments == 180
    more = engine.fragments_after(crashed, 100.0) - engine.fragments_after(quiet, 100.0)
    assert f"{more:.0f}" == "11"
    assert spacejunk_figures(crashed).ceiling == spacejunk_figures(quiet).ceiling
    assert spacejunk_figures(crashed).critical == spacejunk_figures(quiet).critical


def test_twice_as_many_satellites_collide_four_times_as_often_with_one_another():
    alone = [spacejunk_figures(replace(PAGE, satellites=n, fragments=0.0)).collisions_per_year for n in (200, 400)]
    assert alone[1] / alone[0] == pytest.approx(4)


def test_the_chance_of_a_collision_in_ten_years_is_17_4_percent_one_in_52_years_on_average():
    f = spacejunk_figures(IN_1999)
    assert f"{100 * f.chance:.1f}" == "17.4"
    assert f"{f.collisions_per_year:.4f}" == "0.0191"
    assert f"{1 / f.collisions_per_year:.0f}" == "52"


def test_the_closed_solution_is_the_equation_stepped():
    for shell in (PAGE, IN_1999, engine.Shell(600.0, 400, 284.5), replace(PAGE, satellites=0)):
        now, step = shell, 0.05
        for _ in range(2000):
            half = replace(now, fragments=now.fragments + step / 2 * spacejunk_figures(now).change_per_year)
            now = replace(now, fragments=now.fragments + step * spacejunk_figures(half).change_per_year)
        assert now.fragments == pytest.approx(engine.fragments_after(shell, 100.0), rel=1e-6)


def test_without_satellites_nothing_collides_and_the_junk_only_comes_down():
    f = spacejunk_figures(replace(PAGE, satellites=0))
    assert f.collisions_per_year == 0 and f.chance == 0 and f.ceiling == 0 and f.double_years is None
    assert engine.fragments_after(replace(PAGE, satellites=0), 1000.0) < 200


def test_the_doubling_time_is_none_where_there_is_no_doubling():
    assert spacejunk_figures(replace(PAGE, fragments=0.0)).double_years is None
    assert spacejunk_figures(replace(PAGE, fragments=600.0)).double_years is None
    assert spacejunk_figures(replace(PAGE, fragments=2000.0)).double_years is None
    f = spacejunk_figures(PAGE)
    assert f.double_years is not None
    assert engine.fragments_after(PAGE, f.double_years) == pytest.approx(400)


def test_the_count_of_2025_is_over_the_model_s_tipping_number_from_550_km_up_as_the_authors_find_from_520_to_620():
    assert engine.critical(520.0, "all_2025") > OBJECTS_2025 > engine.critical(550.0, "all_2025")
    assert 2 * engine.critical(620.0, "all_2025") < OBJECTS_2025


def test_the_most_crowded_band_stays_a_number_over_a_thousand_years():
    assert math.isfinite(engine.fragments_after(engine.Shell(1000.0, 20_000, 2000.0, "all_2025"), 1000.0))


def test_the_check_cases_hold():
    found = {r.key: r for r in results("spacejunk")}
    assert list(found) == ["runaway", "ceiling", "doubling", "best_case", "ten_years", "air"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["ten_years"]
    assert f"{found['best_case'].measured:.0f}" == "318" and f"{318 / 200:.1f}" == "1.6"
    assert f"{found['air'].measured:.0f}" == "353"
    assert f"{200 / found['runaway'].expected:.3f}" == "0.573"


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"altitude_km": 499.0}, "500 to 1000 km"),
        ({"altitude_km": math.nan}, "500 to 1000 km"),
        ({"satellites": -1}, "0 to 20000"),
        ({"satellites": 20_001}, "0 to 20000"),
        ({"fragments": -1.0}, "naught or more"),
        ({"fragments": math.inf}, "naught or more"),
        ({"fleet": "none"}, "those of 1999"),
    ],
)
def test_it_refuses_a_band_the_model_does_not_know(change, message):
    with pytest.raises(ValueError, match=message):
        replace(PAGE, **change)


def test_it_refuses_years_off_the_page():
    for years in (-1.0, 1001.0, math.nan):
        with pytest.raises(ValueError, match="0 to 1000 years"):
            engine.fragments_after(PAGE, years)
