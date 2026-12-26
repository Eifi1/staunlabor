"""A star writes what it is made of: the engine against the sources and the words of the page ``starspectrum``.

Every figure the page's sentences state is asserted here: the one hydrogen atom in 200 million; calcium's two in a million, 84 of
100 of them ready, and its 340 ready atoms for each of hydrogen's; helium's share; the peak near 9900 K with two thirds of the
hydrogen bare; the order in which the classes show hydrogen's lines; which elements show themselves at the seven letters; the
glow's strongest wavelength; and the checks' figures.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import star_spectrum as engine

pytestmark = pytest.mark.unit

SUN = engine.Star()
#: The page's seven buttons (``CLASS_STARS`` in ``starspectrum-page.tsx``).
BUTTONS = {"O": 40000.0, "B": 20000.0, "A": 9000.0, "F": 6500.0, "G": 5772.0, "K": 4500.0, "M": 3300.0}
BLUE_GREEN = next(line for line in engine.LINES if line.nm == 486.135)


def at(temperature_k: float, electron_pa: float = 20.0) -> engine.StarFigures:
    return engine.figures(engine.Star(temperature_k, electron_pa))


def dark(line: engine.Line, star: engine.Star) -> float:
    return 1 - math.exp(-engine.depth(line, star))


def test_in_the_sun_one_hydrogen_atom_in_two_hundred_million_is_ready():
    for pressure in (1.5, 20.0):
        assert 1 / at(5772, pressure).hydrogen_ready == pytest.approx(2.0e8, rel=0.01)
    # By hand: four times the Boltzmann factor of 10.2 eV, hardly any atom without its electron.
    by_hand = 4 * math.exp(-10.1988358 / (8.617333262e-5 * 5772))
    assert at(5772).hydrogen_ready == pytest.approx(by_hand, rel=1e-5)
    assert at(5772).hydrogen_bare < 1e-5


def test_in_the_sun_calcium_is_rare_but_ready():
    assert engine.ELEMENTS["calcium"].amount == 2e-6
    assert at(5772).calcium_ready == pytest.approx(0.84, abs=0.005)
    assert at(5772).calcium_per_hydrogen == pytest.approx(340, abs=5)
    assert engine.stages("calcium", SUN)[1] > 0.98
    assert engine.LINES[at(5772).darkest].nm == 393.366


def test_helium_is_the_second_most_frequent_element_and_shows_nothing_in_the_sun():
    amounts = sorted(engine.ELEMENTS, key=lambda name: -engine.ELEMENTS[name].amount)
    assert amounts[:2] == ["hydrogen", "helium"] and engine.ELEMENTS["helium"].amount == 0.079
    assert at(5772).helium_ready == pytest.approx(4.5e-18, rel=0.01)
    assert at(5772).shown == ("calcium", "iron", "magnesium", "sodium", "hydrogen")
    assert "helium" in at(20000).shown and "helium" in at(40000).shown


def test_hydrogens_lines_are_strongest_near_9900_kelvin_with_two_thirds_of_it_bare():
    best = at(9900).hydrogen_best_k
    assert best == pytest.approx(9872, abs=1)
    grid = [at(best + d).hydrogen_ready for d in (-50, 0, 50)]
    assert grid[1] == max(grid)
    assert engine.stages("hydrogen", engine.Star(best))[1] == pytest.approx(0.65, abs=0.005)
    # Thinner gas lets go of its electrons sooner: 7700 K at 0.1 Pa, 10 800 K at 100 Pa.
    assert at(9900, 0.1).hydrogen_best_k == pytest.approx(7674, abs=1)
    assert at(9900, 100).hydrogen_best_k == pytest.approx(10786, abs=1)


def test_the_letters_show_hydrogens_lines_in_the_order_of_wikipedias_table():
    """O weak, B medium, A strong, F medium, G weak, K and M very weak."""
    share = {letter: engine.ready(BLUE_GREEN, engine.Star(t)) for letter, t in BUTTONS.items()}
    assert max(share, key=lambda letter: share[letter]) == "A"
    for strong in "BF":
        for weak in "OG":
            assert share[strong] > share[weak] > 100 * max(share["K"], share["M"])
    assert engine.LINES[at(9000).darkest].nm == 656.279


def test_each_button_lies_in_its_class_and_shows_what_the_page_says():
    assert {letter: at(t).letter for letter, t in BUTTONS.items()} == {letter: letter for letter in BUTTONS}
    assert at(9000).shown == ("hydrogen", "calcium")
    assert at(20000).shown == at(40000).shown == ("hydrogen", "helium")
    for cool in (3300, 4500):
        assert set(at(cool).shown) == {"calcium", "sodium", "iron", "magnesium"}
    # Neutral calcium's line is the darkest in the coolest stars, ionized helium's shows only in the hottest.
    assert engine.LINES[at(3300).darkest].nm == 422.673
    ionized_helium = next(line for line in engine.LINES if (line.element, line.lost) == ("helium", 1))
    assert dark(ionized_helium, engine.Star(40000)) > 0.3 > 0.01 > dark(ionized_helium, engine.Star(20000))


def test_a_star_of_thin_hot_gas_may_show_nothing():
    assert at(40000, 0.1).shown == ()


def test_the_classes_begin_where_the_table_has_them():
    for (letter, from_k), (hotter, _) in zip(engine.CLASS_FROM_K[1:-1], engine.CLASS_FROM_K, strict=False):
        assert (at(from_k).letter, at(from_k - 1e-6).letter != letter) == (letter, True)
        assert hotter != letter
    assert at(3000).letter == "M" and at(40000).letter == "O"


def test_the_glow_is_strongest_at_502_nm_for_the_sun_and_in_the_ultraviolet_for_hot_stars():
    assert at(5772).peak_nm == pytest.approx(502.0, abs=0.05)
    assert at(9000).peak_nm < 390 < 700 < at(3300).peak_nm


def test_the_stages_are_shares_and_keep_sahas_ratio():
    star = engine.Star(12000.0, 3.0)
    for name in engine.ELEMENTS:
        assert sum(engine.stages(name, star)) == pytest.approx(1, rel=1e-12)
    # Half the pressure, twice the ratio.
    one, two = engine.stages("hydrogen", star), engine.stages("hydrogen", replace(star, electron_pa=1.5))
    assert two[1] / two[0] == pytest.approx(2 * one[1] / one[0], rel=1e-9)


def test_the_strengths_of_a_blend_add_up():
    """He II's 468.6 nm: NIST's thirteen lines, g·f each, over the 18 states of the third step."""
    parts = 2 * (0.61841 + 0.32317 + 0.032263 + 0.16163)
    parts += 4 * (1.0179 + 0.55666 + 0.0018327 + 0.061853 + 0.032281 + 0.0091698)
    parts += 6 * (0.96946 + 0.048472 + 0.010999)
    assert parts / 18 == pytest.approx(0.8421, abs=5e-4)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"temperature_k": 2999.0}, "temperature"),
        ({"temperature_k": 40001.0}, "temperature"),
        ({"temperature_k": math.nan}, "temperature"),
        ({"electron_pa": 0.09}, "pressure"),
        ({"electron_pa": 101.0}, "pressure"),
    ],
)
def test_a_star_outside_the_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Star(**change)


def test_the_checks_agree():
    found = {result.key: result for result in results("starspectrum")}
    assert set(found) == {"peak", "hydrogen", "ionized", "calcium", "wien", "helium"}
    assert found["peak"].measured == pytest.approx(9872, abs=1)
    assert found["hydrogen"].measured == pytest.approx(1.974e8, rel=1e-3)
    assert found["ionized"].measured == pytest.approx(905, abs=1)
    assert found["calcium"].measured == pytest.approx(335, abs=1)
    # The words' own numbers: the sums over the steps, helium's step with its nine places, the glow's peak.
    assert engine.ELEMENTS["calcium"].steps[:2] == (1.36, 2.35)
    yellow = engine.LINES[engine.HELIUM_YELLOW]
    assert (round(yellow.nm, 1), round(yellow.step_ev, 2), yellow.weight) == (587.6, 20.96, 9.0)
    assert [result.derived for result in found.values()].count(True) == 1 and found["helium"].derived
    for result in found.values():
        assert abs(result.measured / result.expected - 1) <= result.tolerance, result.key
