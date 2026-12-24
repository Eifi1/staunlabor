"""The microscopes' engine against what its page states.

Every figure in the page's sentences is asserted here: light's 240 nm in green and 166 in
violet, a virus of 100 nm below both; the electrons' 3.7 pm at 100 kV, 150 000 times
shorter than green light, and a picture only 700 times finer; the lens open 6.6 mrad, 0.4
degrees, where a light objective has 67; 0.34 nm at best, 0.09 with a corrector at 26 mrad;
0.054 nm at 300 kV beside the 0.047 nm reported; 0.16 against 0.28 nm by the finer reckoning;
what is seen of the seven things; the refusals; and the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import electron_wave_microscope as em
from staunlabor.domain.experiments import microscope_figures
from staunlabor.domain.experiments.electron_interference import LIGHT_M_S, speed_km_s

pytestmark = pytest.mark.unit

#: Wikipedia, "Numerical aperture": "typically 1.52 for immersion oil".
OIL = 1.52
#: Erni and others 2009, the abstract: "resolving an ideal 47 pm spacing".
ERNI_NM = 0.047
#: Weyland and Muller 2005: 1.6 Å calculated with waves, "~2.8Å" by the simple sum.
WAVES_NM, SUM_NM = 0.16, 0.28
#: Ruska's Nobel lecture: 2.2 Å forecast; Wikipedia, "Microscopy": "resolutions of ~20 nanometers" with fluorophores.
FORECAST_NM, GLOWING_NM = 0.22, 20


def at(specimen: str = "flu", light: float = 550.0, kv: float = 100.0, lens: str = "round") -> em.LookFigures:
    """The page's figures with the lens at its best opening."""
    return microscope_figures(em.Look(specimen, light, kv, em.best_mrad(kv, lens), lens))


def test_the_page_starts_with_a_virus_that_light_loses_and_electrons_show():
    f = microscope_figures(em.Look())
    assert (f.light.seen, f.electrons.seen) == ("hidden", "shape")
    assert f"{f.light.detail_nm:.0f}" == "240" and f"{f.electrons.detail_nm:.2f}" == "0.34"
    assert f.electrons.detail_nm == pytest.approx(f.best_nm, rel=0.01)


def test_no_colour_of_light_shows_a_virus_of_a_hundred_nanometres():
    assert f"{at(light=380).light.detail_nm:.0f}" == "166"
    for light in (380, 450, 550, 650, 750):
        for specimen in ("flu", "mosaic", "dna", "atoms"):
            assert at(specimen, light).light.seen == "hidden"
        assert at("bacterium", light).light.seen == "shape"


def test_the_wave_is_150_000_times_shorter_and_the_picture_only_700_times_finer():
    f = at()
    assert f"{f.wave_pm:.1f}" == "3.7"
    assert f.shorter == pytest.approx(150_000, rel=0.01)
    assert f.finer == pytest.approx(700, rel=0.005)
    # Wikipedia: "more than 100,000 times smaller"; Rose: "d = 100λ".
    assert f.best_nm * 1000 / f.wave_pm == pytest.approx(93, abs=0.5)


def test_relativity_counts_since_the_electrons_go_at_more_than_half_the_speed_of_light():
    assert 0.5 < 1000 * speed_km_s(100_000) / LIGHT_M_S < 0.6
    # Without the bracket, as λ = h/√(2meU): 2.24 pm at 300 kV in place of 1.97.
    assert f"{6.62607015e-34 / math.sqrt(2 * 9.1093837139e-31 * 1.602176634e-19 * 3e5) * 1e12:.2f}" == "2.24"


def test_a_spot_is_at_best_just_under_half_as_wide_as_the_light_s_wave():
    assert at().light.detail_nm / 550 == pytest.approx(0.44, abs=0.005)
    assert pytest.approx(0.69, abs=0.001) == em.RAYLEIGH**0.75


def test_the_electrons_are_finer_than_the_light_at_every_setting():
    coarsest = max(em.detail_nm(kv, lens, turn) for kv in (20, 400) for lens in em.LENSES for turn in em.OPENING_MRAD)
    assert coarsest < em.light_detail_nm(em.LIGHT_NM[0])


def test_the_electron_lens_is_open_four_tenths_of_a_degree_and_the_light_s_67():
    assert f"{at().best_mrad:.1f}" == "6.6"
    assert f"{math.degrees(at().best_mrad / 1000):.1f}" == "0.4"
    assert math.degrees(0.017) == pytest.approx(1, abs=0.03)
    assert f"{math.degrees(math.asin(em.LIGHT_OPENING / OIL)):.0f}" == "67"


def test_opening_the_lens_further_makes_the_picture_worse():
    # Twice as open: the wave's disc halves, the lens's grows eightfold.
    best = em.best_mrad(100, "round")
    assert em.spread_nm(100, 2 * best) == pytest.approx(em.spread_nm(100, best) / 2)
    assert em.error_nm("round", 2 * best) == pytest.approx(8 * em.error_nm("round", best))
    for lens in em.LENSES:
        for kv in (20, 75, 100, 300, 400):
            least = em.best_nm(kv, lens)
            around = [em.detail_nm(kv, lens, em.best_mrad(kv, lens) * turn) for turn in (0.5, 0.9, 1.1, 2)]
            assert min(around) > least
            assert em.OPENING_MRAD[0] < em.best_mrad(kv, lens) < em.OPENING_MRAD[1]


def test_the_corrector_shows_neighbouring_atoms_which_the_round_lens_never_does():
    assert em.LENSES == {"round": 1.2, "corrected": 0.005}
    for kv in range(20, 401, 20):
        assert at("atoms", kv=kv).electrons.seen == "hidden"
    assert f"{at('atoms', kv=400).best_nm:.2f}" == "0.19"
    corrected = at("atoms", lens="corrected")
    assert corrected.electrons.seen == "blurred"
    assert f"{corrected.best_nm:.2f}" == "0.09" and f"{corrected.best_mrad:.0f}" == "26"
    strong = at(kv=300, lens="corrected")
    assert f"{strong.best_nm:.3f}" == "0.054" and strong.best_nm > ERNI_NM
    # The corrector with the opening left where it was changes nothing: then the wave sets the limit.
    left = em.Look("atoms", lens="corrected")
    assert microscope_figures(left).electrons.detail_nm == pytest.approx(0.342, abs=0.0005)


def test_the_forecast_and_the_glowing_molecules_lie_below_what_they_are_said_to_beat():
    assert at(kv=400).best_nm < FORECAST_NM < at(kv=100).best_nm
    assert em.light_detail_nm(em.LIGHT_NM[0]) > GLOWING_NM


def test_the_simple_reckoning_is_the_more_pessimistic_one():
    assert at(kv=200).best_nm == pytest.approx(0.256, abs=0.0005)
    assert WAVES_NM < at(kv=200).best_nm < SUM_NM


@pytest.mark.parametrize("specimen", ["hair", "blood", "bacterium", "flu", "mosaic", "dna"])
def test_the_electrons_show_everything_down_to_the_dna(specimen):
    assert at(specimen).electrons.seen == "shape"
    assert at(specimen).light.seen == ("shape" if specimen in ("hair", "blood", "bacterium") else "hidden")


def test_the_things_run_from_a_hair_to_the_distance_between_two_atoms():
    sizes = [thing.size_nm for thing in em.SPECIMENS.values()]
    assert sizes == [80_000, 7_200, 2_000, 100, 18, 2, 0.142]
    assert all(thing.field_nm > thing.size_nm for thing in em.SPECIMENS.values())


def test_a_smeared_pair_one_finest_detail_apart_keeps_a_dip_at_71_per_cent():
    def bell(x: float) -> float:
        return math.exp(-(x**2) / (2 * em.smear_nm(1.0) ** 2))

    assert 2 * bell(0.5) / (1 + bell(1.0)) == pytest.approx(0.71, abs=0.005)


def test_what_is_seen_goes_by_how_many_finest_details_fit_across():
    assert em.seen(0.99, 1.0) == "hidden" and em.seen(1.0, 1.0) == "blurred"
    assert em.seen(2.99, 1.0) == "blurred" and em.seen(em.SHAPE, 1.0) == "shape" and em.SHAPE == 3


def test_what_is_out_of_bounds_is_refused():
    with pytest.raises(ValueError, match="the specimen is one of"):
        em.Look(specimen="cat")
    with pytest.raises(ValueError, match="the lens is one of"):
        em.Look(lens="glass")
    for light in (379.0, 751.0, float("nan")):
        with pytest.raises(ValueError, match="380 to 750 nm"):
            em.Look(light_nm=light)
    for kv in (19.0, 401.0, float("nan")):
        with pytest.raises(ValueError, match="20 to 400 kV"):
            em.Look(kilovolts=kv)
    for opening in (0.9, 40.1, float("nan")):
        with pytest.raises(ValueError, match="1 to 40 mrad"):
            em.Look(opening_mrad=opening)


def test_the_check_cases_say_what_their_words_say():
    found = {r.key: r for r in results("electronmicroscope")}
    assert list(found) == ["wave", "forecast", "light", "round_lens", "opening", "crossing"]
    for r in found.values():
        assert abs(r.measured - r.expected) <= r.tolerance * abs(r.expected), r.key
    assert f"{found['wave'].measured:.3f}" == "1.969"
    assert found["forecast"].expected == pytest.approx(4.4) and f"{found['forecast'].measured:.2f}" == "4.32"
    assert f"{found['light'].measured:.0f}" == "218" and f"{found['round_lens'].measured:.3f}" == "0.256"
    assert f"{found['opening'].measured:.1f}" == "6.0" and f"{found['crossing'].expected:.3f}" == "0.343"
    assert {key for key, r in found.items() if r.derived} == {"forecast", "crossing"}
