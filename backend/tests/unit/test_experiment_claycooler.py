"""The clay pot cooler's engine (``evaporative_cooler.py``) against the physics its page states.

Every figure in the page's sentences is asserted here: the desert's balance, its water and its two days; damp heat and a
mild day; what the wind does, and that without radiation it would do nothing; the wet bulb as the floor over all the
sliders; the comparison with the pots of Mali and with Rehman et al.'s; the phases; the refusals; and the checks' words.
"""

from __future__ import annotations

from dataclasses import replace
from itertools import pairwise, product

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import evaporative_cooler as cooler
from staunlabor.domain.experiments.wet_bulb import latent_j_kg
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

PAGE = cooler.Setup()
SAID = words_of("en")["experiments"]["claycooler"]
DAMP = replace(PAGE, air_c=30.0, humidity_pct=85.0)
MILD = replace(PAGE, air_c=30.0, humidity_pct=40.0)

#: Verploegen et al.'s Mali report (MIT D-Lab 2018), the summary's table: a pot-in-pot's average cooling, °C, in air under
#: 40 % humidity and daily averages of 29 to 37 °C.
MALI_K = 6.7
MALI_HUMIDITY_PCT = 40
MALI_AIR_C = (29, 37)
#: The same report: "not suitable for items that require sustained temperatures below 20 °C (medicine, meat, and dairy
#: products)".
NOT_BELOW_C = 20
#: Rehman et al. (2020): "72% of the previously achieved temperature drop was lost using a dry cloth".
DRY_CLOTH_PCT = 72
#: Luniachek et al. (2017), figure 7: their outer pot's height and diameter, m.
KHARKIV_POT_M = (0.40, 0.18)
#: Force 3 of the Beaufort scale, a gentle breeze, m/s (Wikipedia, "Beaufort scale").
GENTLE_BREEZE_M_S = (3.4, 5.4)
#: Rehman et al. (2020), figure 10, read off: the share their pot-in-pot reaches at 1 m/s.
THEIR_SHARE = 0.64


def test_the_desert_pot_settles_at_23_degrees_on_two_litres_a_day():
    assert (PAGE.air_c, PAGE.humidity_pct, PAGE.wind_m_s, PAGE.water_l) == (38.0, 15.0, 0.5, 2.0)
    f = cooler.figures(PAGE)
    assert f"{f.pot_c:.1f} {f.wet_c:.1f} {f.litres_a_day:.1f}" == "23.1 19.0 2.1"
    assert f"{f.air_w:.0f} {f.walls_w:.0f} {100 * f.share:.0f}" == "27 31 78"
    assert f.drop_k == pytest.approx(38 - f.pot_c)


@pytest.mark.parametrize("setup", [PAGE, DAMP, MILD, cooler.Setup(45.0, 5.0, 5.0), cooler.Setup(15.0, 95.0, 0.2)])
def test_the_settled_pot_evaporates_just_the_heat_that_reaches_it(setup):
    f = cooler.figures(setup)
    assert f.litres_a_day / 86_400 * latent_j_kg(f.pot_c) == pytest.approx(f.air_w + f.walls_w, rel=1e-9)


def test_the_pot_dries_after_19_hours_and_ends_almost_air_warm():
    film = cooler.track(PAGE)
    assert f"{film.dry_h:.1f} {film.coldest_c:.1f}" == "19.1 23.3"
    at = {s.t_h: s for s in film.samples}
    assert len(film.samples) == 289 and at[0.0] == cooler.Sample(0.0, 38.0, 38.0, 2.0)
    assert f"{at[6.0].food_c:.1f} {at[12.0].food_c:.1f} {at[18.0].food_c:.1f}" == "28.1 24.2 23.4"
    assert f"{at[48.0].food_c:.1f} {at[48.0].pot_c:.1f}" == "37.6 37.7" and at[48.0].water_l == 0


def test_the_pot_leads_and_the_vegetables_follow_and_neither_gets_colder_than_the_settled_pot():
    film = cooler.track(PAGE)
    floor = cooler.figures(PAGE).pot_c
    wet = [s for s in film.samples if s.water_l > 0]
    assert all(floor < s.pot_c <= s.food_c for s in wet)
    assert all(b.food_c < a.food_c for a, b in pairwise(wet))
    assert all(b.water_l <= a.water_l for a, b in pairwise(film.samples))


def test_the_heat_of_the_film_adds_up():
    """What the water took is what the pot and the food gave and what came in, summed by hand over the first hours."""
    s = replace(PAGE, wind_m_s=1.0, water_l=4.0)
    samples = cooler.track(s).samples[:61]
    gave = cooler.POT_J_K * (38 - samples[-1].pot_c) + cooler.FOOD_J_K * (38 - samples[-1].food_c)
    h = cooler.convection_w_m2k(1.0)
    came = took = 0.0
    for a, b in pairwise(samples):
        mid = (a.pot_c + b.pot_c) / 2
        walls = cooler.EMISSIVITY * cooler.SIGMA * ((38 + 273.15) ** 4 - (mid + 273.15) ** 4)
        came += 600 * cooler.WET_M2 * (h * (38 - mid) + walls)
        took += (a.water_l - b.water_l) * latent_j_kg(mid)
    assert took == pytest.approx(gave + came, rel=2e-3)


def test_damp_heat_leaves_little_to_cool_and_a_mild_day_eight_degrees():
    damp, mild = cooler.figures(DAMP), cooler.figures(MILD)
    assert f"{damp.drop_k:.1f} {mild.drop_k:.1f}" == "1.8 8.0"
    assert cooler.track(DAMP).dry_h is None


def test_hot_wind_makes_the_wet_pot_colder_and_costs_water():
    calm, gale = (cooler.figures(replace(PAGE, wind_m_s=w)) for w in cooler.WIND_M_S)
    assert f"{calm.pot_c:.1f} {gale.pot_c:.1f}" == "25.1 19.7"
    assert f"{calm.litres_a_day:.1f} {gale.litres_a_day:.1f}" == "1.5 6.1"
    winds = [cooler.figures(replace(PAGE, wind_m_s=w / 5)).pot_c for w in range(1, 26)]
    assert all(b < a for a, b in pairwise(winds))


def test_without_radiation_the_wind_would_not_matter(monkeypatch):
    monkeypatch.setattr(cooler, "EMISSIVITY", 0.0)
    pots = [cooler.figures(replace(PAGE, wind_m_s=w)).pot_c for w in (0.2, 1.0, 5.0)]
    assert pots == pytest.approx([pots[0]] * 3, abs=1e-9)


def test_no_setting_of_the_sliders_takes_the_pot_below_the_wet_bulb_or_above_the_air():
    ends = product((15, 25, 35, 45), (5, 20, 50, 80, 95), (0.2, 1, 5))
    for air, humidity, wind in ends:
        f = cooler.figures(cooler.Setup(air, humidity, wind))
        assert f.wet_c < f.pot_c < air and 0 < f.share < 1


def test_real_pots_cool_less_than_the_model():
    f = cooler.figures(replace(PAGE, air_c=33.0, humidity_pct=25.0))
    assert f"{f.drop_k:.1f}" == "11.2" and f.drop_k > MALI_K
    share = cooler.figures(replace(PAGE, wind_m_s=1.0)).share
    assert f"{100 * share:.0f}" == "85" and share > THEIR_SHARE


def test_the_sources_figures_stand_in_the_page_s_sentences():
    model = SAID["model"]
    assert f"{MALI_K} °C" in model["measured"] and f"less than {MALI_HUMIDITY_PCT} % humidity" in model["measured"]
    assert f"{MALI_AIR_C[0]} to {MALI_AIR_C[1]} °C" in model["measured"]
    assert f"{DRY_CLOTH_PCT} % of the cooling is lost" in model["cloth"]
    assert f"must stay below {NOT_BELOW_C} °C" in model["milk"]


def test_the_strongest_wind_is_a_gentle_breeze():
    assert GENTLE_BREEZE_M_S[0] <= cooler.WIND_M_S[1] <= GENTLE_BREEZE_M_S[1]
    assert "5 m/s is a gentle breeze outside (force 3)" in SAID["play"]["wind_hint"]


def test_the_pot_of_kharkiv_was_narrower_and_taller_than_the_page_s():
    radius, height = cooler.OUTER_M
    assert KHARKIV_POT_M[0] > height and KHARKIV_POT_M[1] < 2 * radius


def test_little_water_is_gone_before_the_vegetables_are_cold():
    """Why the status says "as long as the sand is wet"."""
    film = cooler.track(replace(PAGE, water_l=0.5))
    assert film.dry_h is not None and f"{film.dry_h:.1f} {film.coldest_c:.1f}" == "3.0 31.2"


def test_the_pot_s_own_numbers_are_those_of_the_legends():
    assert f"{cooler.WET_M2:.2f} {cooler.LEWIS:.2f}" == "0.43 0.82"
    assert f"{cooler.POT_J_K / 1000:.1f} {cooler.FOOD_J_K / 1000:.1f}" == "86.5 12.6"
    assert f"{cooler.INSIDE_W_M2K * cooler.HOLLOW_M2:.1f}" == "1.4"


def test_a_moment_is_cooling_cold_dry_or_damp():
    f, film = cooler.figures(PAGE), cooler.track(PAGE)
    said = [cooler.phase(f, s) for s in film.samples]
    assert said[0] == "cooling" and said[108] == "cold" and said[-1] == "dry"
    assert [a for a, b in pairwise([*said, ""]) if a != b] == ["cooling", "cold", "dry"]
    assert cooler.phase(cooler.figures(DAMP), cooler.track(DAMP).samples[-1]) == "damp"


def test_the_least_water_in_the_driest_gale_is_gone_within_half_an_hour():
    film = cooler.track(cooler.Setup(45.0, 5.0, 5.0, 0.5))
    assert film.dry_h is not None and film.dry_h < 0.5
    assert all(s.water_l == 0 for s in film.samples[3:]) and film.samples[-1].food_c == pytest.approx(45, abs=0.01)


def test_the_trick_s_chart_runs_from_dry_to_damp_and_closes_the_gap():
    lines = cooler.by_humidity(PAGE)
    assert [row[0] for row in lines] == [5.0 * i for i in range(1, 20)]
    assert all(a[1] < b[1] and a[2] < b[2] for a, b in pairwise(lines))
    assert 38 - lines[0][1] > 15 and 38 - lines[-1][1] < 1


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"air_c": 14.9}, "15 to 45"),
        ({"humidity_pct": 96.0}, "5 to 95"),
        ({"wind_m_s": float("nan")}, "0.2 to 5"),
        ({"water_l": 0.4}, "0.5 to 4"),
    ],
)
def test_a_setting_off_the_sliders_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold_with_the_figures_their_words_give():
    found = {r.key: r for r in results("claycooler")}
    assert list(found) == ["wet", "kharkiv", "water", "pot", "litres", "store"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    shown = {"wet": "15.5", "kharkiv": "4.5", "pot": "23.1", "store": "86.5"}
    assert {k: f"{found[k].measured:.1f}" for k in shown} == shown
    assert f"{found['water'].measured:.2f} {found['litres'].measured:.2f}" == "1.77 2.06"
    ends = [cooler.figures(cooler.Setup(18.0, 55.0, w)).drop_k for w in (0.3, 1.7)]
    assert [f"{drop:.1f}" for drop in ends] == ["3.8", "4.8"]


def test_the_steps_of_the_derived_checks():
    f = cooler.figures(PAGE)
    assert f"{(f.air_w + f.walls_w) / cooler.WET_M2:.0f} {cooler.WET_M2:.3f}" == "137 0.426"
    assert f"{f.litres_a_day / 86_400 * 1000 / cooler.WET_M2:.4f}" == "0.0559"

    def layer(heat: float, outer: tuple[float, float], inner: tuple[float, float]) -> float:
        return heat * 3.141592653589793 * (outer[0] ** 2 * outer[1] - inner[0] ** 2 * inner[1]) / 1000

    layers = (
        layer(cooler.INNER_J_M3K, cooler.INNER_M, cooler.HOLLOW_M),
        layer(cooler.SAND_J_M3K, cooler.SAND_M, cooler.INNER_M),
        layer(cooler.OUTER_J_M3K, cooler.OUTER_M, cooler.SAND_M),
    )
    assert [f"{kj:.1f}" for kj in layers] == ["6.2", "41.4", "39.0"]
