"""The shrew's engine (``body_warmth.py``) against the physics and the measurements its page states.

Every figure in the page's sentences is asserted here: the shrew that eats what it weighs, the elephant's fortieth, how
much of the difference is the small body's and how much the cold's, how
much the air takes against the fire at rest, the mass from which rest alone keeps warm, how long the fat lasts, the
critical temperatures, the cold and the warm night, the thirty measured shrews and the wild ones that burn more than
the page's; the cooling against its exponential; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.shrew import CASES
from staunlabor.domain.experiments import body_warmth as engine
from staunlabor.domain.experiments import shrew_figures

pytestmark = pytest.mark.unit

PAGE = engine.Setup()
TINY = 0.0018
ELEPHANT = 6000.0


def run(**change: float) -> engine.Figures:
    return shrew_figures(replace(PAGE, **change))


def test_the_shrew_eats_what_it_weighs_and_the_elephant_a_fiftieth():
    f = run()
    assert f"{f.food_g:.1f}" == "8.0" and f"{100 * f.food_share:.0f}" == "100"
    assert f"{f.day_j / 1000:.0f}" == "37"
    tiny, large = run(mass_kg=TINY), run(mass_kg=ELEPHANT)
    assert f"{tiny.food_g:.1f}" == "3.8" and f"{tiny.food_share:.1f}" == "2.1"
    assert f"{large.food_g / 1000:.0f}" == "128" and f"{100 * large.food_share:.1f}" == "2.1"
    assert 150 / ELEPHANT == engine.ELEPHANT_SHARE == 1 / 40


def test_a_small_body_makes_29_of_the_difference_and_the_cold_only_1_6():
    """At 30 °C moving about warms both enough; at 10 °C only the shrew has to heat on top."""
    small, large = run(air_c=30), run(air_c=30, mass_kg=ELEPHANT)
    assert small.awake_w == engine.ACTIVITY * small.rest_w and large.awake_w == engine.ACTIVITY * large.rest_w
    assert f"{small.food_share / large.food_share:.0f}" == "29"
    assert f"{run().food_share / small.food_share:.1f}" == "1.6"
    assert run(mass_kg=ELEPHANT).food_share == large.food_share


def test_the_two_rules_are_written_as_their_sources_have_them():
    """A hundred times the mass, 32 times the fire; 5.7 mW/K at one gram; the roots 0.495 and 0.255."""
    assert f"{engine.rest_w(1.0) / engine.rest_w(0.01):.0f}" == "32"
    assert f"{1000 * engine.conductance_w_k(0.001, 1.0):.1f}" == "5.7"
    assert f"{1 + engine.CONDUCTANCE_POWER:.3f}" == "0.495"
    assert f"{engine.KLEIBER_POWER - 1 - engine.CONDUCTANCE_POWER:.3f}" == "0.255"
    assert f"{engine.conductance_w_k(1.0, 1.0) * 27:.2f}" == "4.71"


def test_the_prey_gives_4_7_kilojoules_a_gram():
    assert f"{engine.FOOD_J_G / 1000:.1f}" == "4.7"


def test_the_air_takes_4_7_times_what_the_shrew_makes_at_rest_and_15_per_cent_of_the_elephant_s():
    f, large = run(), run(mass_kg=ELEPHANT)
    assert f"{f.loss_w / f.rest_w:.1f}" == "4.7"
    assert f"{100 * large.loss_w / large.rest_w:.0f}" == "15"
    assert f"{f.rest_w:.3f}" == "0.091" and f"{f.loss_w:.2f}" == "0.43"
    assert f"{large.rest_w:.0f}" == "2318" and f"{large.loss_w:.0f}" == "349"


def test_rest_alone_keeps_warm_from_3_6_kilograms_on():
    f = run()
    assert f"{f.warm_from_kg:.1f}" == "3.6"
    at = run(mass_kg=f.warm_from_kg)
    assert at.loss_w == pytest.approx(at.rest_w)
    assert run(mass_kg=3).loss_w > run(mass_kg=3).rest_w and run(mass_kg=4).loss_w < run(mass_kg=4).rest_w
    assert f"{run(air_c=0).warm_from_kg:.0f}" == "12"


def test_the_fat_lasts_the_shrew_hours_and_the_elephant_weeks():
    assert f"{run().fast_h:.0f}" == "19" and f"{run(fat=0.02).fast_h:.1f}" == "3.8"
    assert f"{run(mass_kg=TINY).fast_h:.0f}" == "9"
    assert f"{run(mass_kg=ELEPHANT).fast_h / 24:.0f}" == "37"


def test_under_the_critical_air_rest_no_longer_warms():
    assert f"{run().critical_c:.0f}" == "31" and f"{run(mass_kg=0.02).critical_c:.1f}" == "29.8"
    edge = run(air_c=20, mass_kg=0.5)
    assert run(air_c=edge.critical_c, mass_kg=0.5).loss_w == pytest.approx(edge.rest_w)
    assert run(mass_kg=ELEPHANT).critical_c < -20


def test_ten_degrees_colder_cost_37_per_cent_more_and_only_20_in_the_wild():
    assert f"{100 * (run(air_c=0).day_j / run().day_j - 1):.0f}" == "37"
    # Speakman 1997: the natural logarithm of a wild day falls by 0.018 a degree.
    assert f"{100 * (math.exp(0.18) - 1):.0f}" == "20"
    # From 20 °C on moving about warms enough: no less food in warmer air.
    assert run(air_c=21).day_j == run(air_c=30).day_j == pytest.approx(run(air_c=20).day_j, rel=0.01)


def test_a_coat_twice_as_good_saves_37_per_cent_and_no_better_one_saves_more():
    assert f"{100 * (1 - run(fur=2).day_j / run().day_j):.0f}" == "37"
    assert run(fur=3).day_j == run(fur=2).day_j


def test_the_night_cooled_to_12_degrees_saves_the_small_and_nothing_for_the_large():
    tiny, large = run(mass_kg=TINY, cold_h=8), run(mass_kg=ELEPHANT, cold_h=8)
    assert tiny.night is not None and large.night is not None
    assert tiny.night.end_c == 12 and f"{100 * tiny.saved:.0f}" == "30"
    assert large.night.end_c == 37 and large.saved == pytest.approx(0, abs=1e-12)
    assert run().night is None and run().saved == 0
    kilo = run(mass_kg=1, cold_h=8)
    assert kilo.night is not None
    assert f"{kilo.night.end_c:.0f}" == "24" and f"{100 * kilo.saved:.0f}" == "4"


def test_a_shrew_cools_in_half_an_hour_and_an_elephant_in_19_days():
    assert f"{run().cooling_s / 60:.0f}" == "29"
    assert f"{run(mass_kg=ELEPHANT).cooling_s / 86400:.0f}" == "19"


def test_the_cooling_steps_agree_with_much_finer_ones():
    """The balance of heat: what was made, less what was lost, is what the body holds."""
    setup = replace(PAGE, mass_kg=0.5, cold_h=6)
    cold = engine.night(setup)
    store = engine.TISSUE_J_KG_K * setup.mass_kg
    leak = engine.conductance_w_k(setup.mass_kg, setup.fur)
    rest = engine.rest_w(setup.mass_kg)
    body, made = engine.BODY_C, 0.0
    steps = 200_000
    dt = setup.cold_h * 3600 / steps
    for _ in range(steps):
        fire = rest * engine.Q10 ** ((body - engine.BODY_C) / 10)
        made += fire * dt
        body += dt * (fire - leak * (body - setup.air_c)) / store
    assert cold.end_c > engine.COLD_BODY_C
    assert cold.end_c == pytest.approx(body, abs=1e-3) and cold.heat_j == pytest.approx(made, rel=1e-4)
    assert cold.wake_j == pytest.approx(store * (engine.BODY_C - body), rel=1e-3)


def test_28_of_30_measured_shrews_eat_between_half_and_twice_the_page_s():
    def mean(air_c: float) -> tuple[float, int]:
        ratios = [share / run(mass_kg=grams / 1000, air_c=air_c).food_share for grams, share in engine.MEASURED]
        return math.exp(math.fsum(map(math.log, ratios)) / len(ratios)), sum(0.5 <= r <= 2 for r in ratios)

    assert len(engine.MEASURED) == 30
    at_10, within = mean(10)
    assert within == 28 and f"{at_10:.1f}" == "1.1"
    assert f"{mean(20)[0]:.1f}" == "1.7"
    assert (min(s for _, s in engine.MEASURED), max(s for _, s in engine.MEASURED)) == (0.42, 3.84)


def test_wild_shrews_burn_more_than_the_page_s():
    """58.1 kJ a day (8.2 g, Poland, 2005) and some 90 (Speakman 1997); at rest 24 kJ against Kleiber's 7.9."""
    day = run(mass_kg=0.0082).day_j / 1000
    assert 1.4 < 58.1 / day < 1.6 and 90 / (run().day_j / 1000) > 2
    kleiber = run().rest_w * 86.4
    assert f"{kleiber:.1f}" == "7.9" and f"{24 / kleiber:.0f}" == "3"


def test_what_is_no_animal_is_refused():
    for change, what in (
        ({"mass_kg": 0.001}, "mass"),
        ({"mass_kg": 6001}, "mass"),
        ({"mass_kg": math.nan}, "mass"),
        ({"air_c": -21}, "air"),
        ({"air_c": 31}, "air"),
        ({"fur": 0.4}, "coat"),
        ({"fat": 0.31}, "fat"),
        ({"cold_h": 13}, "cold sleep"),
    ):
        with pytest.raises(ValueError, match=what):
            run(**change)


def test_the_checks_hold_and_say_what_the_page_says():
    found = {r.key: r for r in results("shrew")}
    assert list(found) == ["food", "elephant", "mouse", "loss", "fast", "crossing"]
    assert found["food"].expected == 10 and f"{found['food'].measured:.1f}" == "7.7"
    average, most = next(case for case in CASES if case.key == "elephant").sources
    assert "about 150 kg" in average.quote and "as much as 300 kg" in most.quote
    assert found["elephant"].expected == 150 and f"{found['elephant'].measured:.0f}" == "128"
    assert found["mouse"].expected == 29 and f"{found['mouse'].measured:.1f}" == "29.8"
    assert f"{found['loss'].expected:.2f}" == "1.51"
    assert f"{found['loss'].expected / 4.184 * 3600:.0f}" == "1295"
    assert f"{found['fast'].expected:.1f}" == "19.1"
    assert f"{found['crossing'].expected:.2f}" == "3.58"
