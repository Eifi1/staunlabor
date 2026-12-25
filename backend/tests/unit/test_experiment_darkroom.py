"""The engine of "Four atoms of silver" against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: eight atoms a grain in the moon and 95.8 % of the grains
developed, four on the wall and 56.7 %; the print the other way round, 1.5 and 35.4 %, the sky almost black; 21 billion silver ions in a cube of
1 µm and a gain of 5.2 billion; half of the grains at 3.67 atoms; a quarter of the light for twice the edge, 25 times less
for the coarsest film than for the finest; 9.5 % and four in a million at a tenth of an atom, for a good five times the light; density 1.30 at most, a
twentieth of the light; the steepest rise 2.34, flatter with one atom and with mixed grains; the grains drawn; the
refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import darkroom_figures
from staunlabor.domain.experiments import silver_photography as engine

pytestmark = pytest.mark.unit

PAGE = engine.Film()


def _share(mean: float, threshold: int) -> float:
    """``P(X ≥ n)`` from the Poisson terms themselves, summed the long way."""
    return math.fsum(math.exp(-mean + k * math.log(mean) - math.lgamma(k + 1)) for k in range(threshold, 400))


def test_the_page_s_film_has_eight_atoms_a_grain_in_the_moon_and_four_on_the_wall():
    f = darkroom_figures(PAGE)
    assert (PAGE.grain_um, PAGE.threshold, PAGE.light_um2) == (1.0, 4, 8.0)
    assert f.atoms == 8.0 and engine.WALL == 0.5
    assert f"{100 * f.moon:.1f}" == "95.8" and f"{100 * f.wall:.1f}" == "56.7"
    assert f"{f.moon_density:.2f}" == "1.25" and f"{f.wall_density:.2f}" == "0.74"


def test_the_print_turns_the_negative_round_again():
    f = darkroom_figures(PAGE)
    assert f"{100 * f.moon_print:.1f}" == "1.5" and f"{100 * f.wall_print:.1f}" == "35.4"
    # The picture's sky has 16 to 26 % of the moon's light: nearly all of its grains are black on the print.
    assert all(engine.developable(engine.print_atoms(PAGE, tone), 4) > 0.98 for tone in (0.16, 0.2, 0.26))
    assert f.moon > f.wall and f.moon_print < f.wall_print
    # Behind the negative's middle density the print gets the light for half of its grains.
    half = engine.half_atoms(4)
    assert engine.print_atoms(replace(PAGE, light_um2=half), 1.0) == pytest.approx(half, rel=1e-12)
    # By hand: λ½·10^(D½ − D).
    by_hand = half * 10 ** (engine.LAYERS * (0.5 - f.moon) / math.log(10))
    assert engine.developable(by_hand, 4) == pytest.approx(f.moon_print, rel=1e-12)


def test_the_share_is_the_poisson_sum_on_both_sides_of_the_threshold():
    for threshold in range(1, 11):
        for mean in (0.02, 0.5, 1.0, 3.9, 4.0, 9.99, 10.0, 25.0, 200.0):
            assert engine.developable(mean, threshold) == pytest.approx(_share(mean, threshold), rel=1e-10)
    assert engine.developable(0.0, 1) == 0.0 and engine.developable(800.0, 10) == 1.0


def test_a_cube_of_one_micrometre_holds_21_billion_silver_ions_five_billion_for_each_atom_needed():
    f = darkroom_figures(PAGE)
    assert f"{f.ions / 1e9:.1f}" == "20.8" and f"{f.ions / 1e9:.0f}" == "21"
    assert f"{f.gain / 1e9:.1f}" == "5.2"


def test_half_of_the_grains_have_four_atoms_at_3_67_on_average_and_twice_the_edge_needs_a_quarter_of_the_light():
    f = darkroom_figures(PAGE)
    assert f"{f.half_um2:.2f}" == "3.67"
    assert _share(f.half_um2, 4) == pytest.approx(0.5, rel=1e-12)
    assert engine.half_atoms(1) == pytest.approx(math.log(2), rel=1e-12)
    coarse = darkroom_figures(replace(PAGE, grain_um=2.0))
    assert f.half_um2 / coarse.half_um2 == pytest.approx(4.0, rel=1e-12)
    fine = darkroom_figures(replace(PAGE, grain_um=0.5))
    # Half the edge under the same light: a quarter of the atoms.
    assert fine.atoms == 2.0 and f"{100 * fine.moon:.1f}" == "14.3"
    low, high = engine.GRAIN_UM
    assert (high / low) ** 2 == pytest.approx(25.0, rel=1e-12)


def test_a_tenth_of_an_atom_blackens_every_tenth_grain_at_a_threshold_of_one_and_four_in_a_million_at_four():
    assert engine.STRAY == 0.1
    assert f"{100 * darkroom_figures(replace(PAGE, threshold=1)).stray:.1f}" == "9.5"
    assert f"{1e6 * darkroom_figures(PAGE).stray:.0f}" == "4"
    # The price: a good five times the light until half of the grains have enough, whatever their size.
    for grain in engine.GRAIN_UM:
        four, one = (darkroom_figures(replace(PAGE, grain_um=grain, threshold=n)).half_um2 for n in (4, 1))
        assert f"{four / one:.1f}" == "5.3"


def test_with_too_little_light_fewer_than_one_grain_in_a_hundred_is_ready_even_in_the_moon():
    f = darkroom_figures(replace(PAGE, light_um2=engine.LIGHT_UM2[0]))
    assert f.wall < f.moon < 1e-5
    # The page's line for that names several atoms: with a threshold of one it is never told.
    least = replace(PAGE, light_um2=engine.LIGHT_UM2[0], grain_um=engine.GRAIN_UM[0], threshold=1)
    assert darkroom_figures(least).moon > 0.01


def test_the_blackest_film_lets_a_twentieth_of_the_light_through():
    assert engine.LAYERS == 3.0
    f = darkroom_figures(replace(PAGE, light_um2=200.0))
    assert f"{f.moon_density:.2f}" == "1.30"
    assert f"{100 * 10**-f.moon_density:.0f}" == "5"


def _steepest(pairs: list[tuple[float, float]]) -> float:
    """The steepest rise of density for ten times the light, by differences, of a film with ``(edge, part)`` grains."""

    def black(log: float) -> float:
        return sum(part * engine.density(engine.developable(10**log * edge**2, 4)) for edge, part in pairs)

    step = 1e-3
    return max((black(k * step + step) - black(k * step)) / step for k in range(-1500, 2500))


def test_the_curve_rises_by_2_34_at_its_steepest_less_with_one_atom_and_less_with_mixed_grains():
    f = darkroom_figures(PAGE)
    assert f"{f.contrast:.2f}" == "2.34"
    assert _steepest([(1.0, 1.0)]) == pytest.approx(f.contrast, rel=1e-5)
    assert f"{darkroom_figures(replace(PAGE, threshold=1)).contrast:.2f}" == "1.10"
    assert _steepest([(0.5, 1 / 3), (1.0, 1 / 3), (2.0, 1 / 3)]) < 0.6 * f.contrast


def test_the_drawn_grains_follow_the_shares_and_more_light_takes_no_atom_away():
    tones = [1.0] * 20_000 + [engine.WALL] * 20_000
    atoms = engine.grains(PAGE, tones)
    f = darkroom_figures(PAGE)
    moon = sum(k >= 4 for k in atoms[:20_000]) / 20_000
    wall = sum(k >= 4 for k in atoms[20_000:]) / 20_000
    assert moon == pytest.approx(f.moon, abs=0.006) and wall == pytest.approx(f.wall, abs=0.01)
    assert max(atoms) == engine.MOST_ATOMS == 12
    brighter = engine.grains(replace(PAGE, light_um2=9.0), tones)
    assert all(b >= a for a, b in zip(atoms, brighter, strict=True))
    printed = engine.grains(PAGE, tones, printed=True)
    assert sum(k >= 4 for k in printed[:20_000]) / 20_000 == pytest.approx(f.moon_print, abs=0.004)
    assert sum(k >= 4 for k in printed[20_000:]) / 20_000 == pytest.approx(f.wall_print, abs=0.004)
    assert engine.grains(replace(PAGE, seed=2), tones) != atoms
    assert engine.grains(PAGE, [0.0, 0.0]) == [0, 0]


def test_the_bounds_are_the_ones_the_page_states_and_nothing_else_is_taken():
    assert engine.GRAIN_UM == (0.4, 2.0) and engine.THRESHOLD == (1, 10) and engine.LIGHT_UM2 == (0.1, 200.0)
    for wrong, said in (
        ({"grain_um": 0.3}, "0.4 to 2"),
        ({"grain_um": math.nan}, "0.4 to 2"),
        ({"threshold": 0}, "1 to 10"),
        ({"threshold": 2.5}, "1 to 10"),
        ({"light_um2": 0.0}, "0.1 to 200"),
        ({"light_um2": math.inf}, "0.1 to 200"),
        ({"seed": 0}, "seed"),
    ):
        with pytest.raises(ValueError, match=said):
            replace(PAGE, **wrong)
    with pytest.raises(ValueError, match="naught or more"):
        engine.developable(-1.0, 4)
    with pytest.raises(ValueError, match="naught to one"):
        engine.grains(PAGE, [1.5])


def test_the_checks_hold_and_their_words_quote_their_figures():
    found = {r.key: r for r in results("darkroom")}
    assert set(found) == {"one_hit", "ninety_five", "double_size", "stray", "gain", "blackest"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['one_hit'].measured:.3f}" == "0.632"
    assert found["ninety_five"].measured == pytest.approx(0.95, abs=5e-5)
    assert f"{found['stray'].measured * 1e6:.2f}" == "3.85"
    assert f"{found['gain'].measured / 1e9:.2f}" == "5.19"
    assert f"{found['blackest'].measured:.4f}" == "1.3029"
    assert f"{100 * math.exp(-1):.0f}" == "37" and f"{1e6 * 0.1**4 / 24 * math.exp(-0.1):.2f}" == "3.77"
    assert f"{6.473e-12 / 187.77 * 6.02214076e23:.3e}" == "2.076e+10"
    assert f"{found['ninety_five'].setting['light_um2']:.4f}" == "7.7535"
    # What the words take from the sources and the model does not compute.
    assert "3 to 6 silver atoms" in found["ninety_five"].sources[3].quote
    assert "about 30 silver atoms" in found["ninety_five"].sources[3].quote
    assert "0.2 to 2 microns" in found["double_size"].sources[1].quote
