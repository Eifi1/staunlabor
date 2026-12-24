"""The voice in helium: its engine against the sources and the figures its page states.

Every figure in the page's sentences is asserted here: the speeds of sound in air, the pure gases and half helium; the
factors 2.94, 0.39 and 1.37; the a's formants, its loudest harmonic and the length it sounds like; how little a tenth
of helium does and where the resonances double; the children's formants over the men's; the i with walls that give;
the heavy gas's heat capacity out of NIST's equation; the scaling, the pulse, the refusals and the checks.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import heliumvoice_figures
from staunlabor.domain.experiments import voice_helium as engine
from staunlabor.domain.experiments import vowel_tubes as tubes

pytestmark = pytest.mark.unit


def _voice(gas: str = "helium", share_pct: float = 50.0, vowel: str = "a", pitch_hz: float = 120.0):
    return heliumvoice_figures(engine.Setup(gas, share_pct, vowel, pitch_hz))


@pytest.mark.parametrize(
    ("gas", "share", "speed", "ratio"),
    [
        ("helium", 0.0, "353", "1.00"),
        ("helium", 100.0, "1036", "2.94"),
        ("sf6", 100.0, "139", "0.39"),
        ("helium", 50.0, "484", "1.37"),
    ],
)
def test_sound_runs_as_fast_as_the_page_says(gas, share, speed, ratio):
    f = _voice(gas, share)
    assert (f"{f.speed_m_s:.0f}", f"{f.ratio:.2f}") == (speed, ratio)


def test_half_helium_weighs_16_5_grams_a_mole_instead_of_29():
    air, helium = engine.MOLAR_KG["air"], engine.MOLAR_KG["helium"]
    assert (f"{500 * (air + helium):.1f}", f"{1000 * air:.0f}") == ("16.5", "29")
    assert engine.gamma("helium", 0.5) == pytest.approx(1.5)


def test_averaging_the_speeds_instead_of_the_masses_would_give_695():
    assert f"{(engine.speed_m_s('helium', 0) + engine.speed_m_s('helium', 1)) / 2:.0f}" == "695"


def test_the_heavy_gas_takes_its_heat_from_nists_equation():
    t = engine.BODY_K / 1000
    shomate = 58.90319 + 255.5399 * t - 252.2747 * t**2 + 88.76063 * t**3 - 1.608971 / t**2
    assert f"{shomate:.2f}" == f"{engine.HEAT_J_MOL_K['sf6']:.2f}"


def test_a_little_helium_does_little_and_83_percent_doubles():
    assert f"{100 * (_voice(share_pct=10.0).ratio - 1):.0f}" == "5"
    assert f"{100 * (1 - _voice('sf6', 10.0).ratio):.0f}" == "19"
    assert _voice(share_pct=82.5).ratio < 2 <= _voice(share_pct=83.0).ratio


def test_the_a_in_half_helium():
    f = _voice()
    assert (f"{f.air_hz[0]:.0f}", f"{f.breath_hz[0]:.0f}") == ("677", "929")
    assert (f.air_loudest, f.breath_loudest) == (6, 8)
    assert (f"{f.length_cm:.1f}", f"{f.acts_cm:.1f}") == ("17.1", "12.5")


def test_childrens_a_lies_about_as_much_higher_than_mens():
    men, children = tubes.CHART["a"]["men"], tubes.CHART["a"]["children"]
    assert [f"{children[k] / men[k]:.2f}" for k in (0, 2)] == ["1.31", "1.29"]


def test_walls_that_give_hold_the_is_lowest_resonance_back():
    air, half = _voice(share_pct=0.0, vowel="i"), _voice(vowel="i")
    assert (f"{air.air_hz[0]:.0f}", f"{air.air_walls_hz:.0f}") == ("265", "320")
    assert (f"{half.breath_hz[0]:.0f}", f"{half.breath_walls_hz:.0f}") == ("363", "408")
    assert f"{half.breath_walls_hz / half.air_walls_hz:.2f}" == "1.28"


@pytest.mark.parametrize("gas", engine.GASES)
@pytest.mark.parametrize("vowel", tubes.VOWELS)
def test_walls_follow_the_formula_as_duncan_prints_it(gas, vowel):
    f = _voice(gas, 40.0, vowel)
    stiff = engine.gamma(gas, 0.4) / engine.gamma(gas, 0.0)
    printed = f.ratio * math.sqrt(f.air_walls_hz**2 + (stiff / f.ratio**2 - 1) * engine.WALL_HZ**2)
    assert f.breath_walls_hz == pytest.approx(printed)


@pytest.mark.parametrize("vowel", tubes.VOWELS)
def test_multiplying_airs_resonances_is_seeking_them_in_the_gas(vowel):
    # Pure helium's 1036 m/s lies beyond the talking tubes' bounds; nine tenths do not.
    sought = tubes.formants_hz(tubes.preset("mri", vowel), engine.speed_m_s("helium", 0.9), True)
    scaled = engine.formants_hz(vowel, engine.ratio("helium", 0.9))
    assert scaled[: len(sought)] == pytest.approx(sought, rel=1e-9)
    assert engine.resonances_hz(vowel)[:3] == pytest.approx(
        tubes.formants_hz(tubes.preset("mri", vowel), engine.speed_m_s("helium", 0.0), True)[:3], rel=1e-9
    )


def test_no_resonance_is_missing_below_the_top_in_the_slowest_gas():
    assert engine.ratio("sf6", 1.0) * engine.AIR_TOP_HZ > engine.TOP_HZ


@pytest.mark.parametrize("vowel", tubes.VOWELS)
def test_the_scans_step_misses_no_pair_of_resonances(vowel):
    found = engine.resonances_hz(vowel)
    tube, sound = tubes.preset("mri", vowel), engine.speed_m_s("helium", 0.0)
    signs = [tubes.denominator(tube, 2.0 * k, sound, True) > 0 for k in range(int(engine.AIR_TOP_HZ / 2) + 1)]
    assert sum(a != b for a, b in itertools.pairwise(signs)) == len(found)


def test_the_crest_runs_to_the_lips_and_back_and_fades():
    length, sound = 0.171, 342.0
    crossing = length / sound
    for part, place in ((0.0, 0.0), (0.5, 0.5), (1.5, 0.5), (1.75, 0.25), (2.25, 0.25)):
        assert engine.pulse(part * crossing, 100.0, length, sound)[0] == pytest.approx(place, abs=1e-9)
    strengths = [engine.pulse(k * crossing, 100.0, length, sound)[1] for k in range(5)]
    assert strengths == sorted(strengths, reverse=True)
    assert engine.pulse(0.0101, 100.0, length, sound) == pytest.approx(engine.pulse(0.0001, 100.0, length, sound))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"gas": "neon"}, "helium or sf6"),
        ({"share_pct": -1.0}, "0 to 100 percent"),
        ({"share_pct": 101.0}, "0 to 100 percent"),
        ({"share_pct": math.nan}, "0 to 100 percent"),
        ({"vowel": "y"}, "a, e, i, o or u"),
        ({"pitch_hz": 59.0}, "60 to 300 times"),
        ({"pitch_hz": 301.0}, "60 to 300 times"),
    ],
)
def test_it_refuses_what_no_slider_sets(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)


def test_the_checks_hold_to_their_words():
    found = {r.key: r for r in results("heliumvoice")}
    assert list(found) == ["helium", "sf6", "diver", "half", "walls", "shift"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert f"{found['helium'].expected:.1f}" == "1036.2"
    assert (f"{found['sf6'].expected:.1f}", f"{found['sf6'].measured:.1f}") == ("137.8", "138.8")
    assert f"{100 * found['sf6'].deviation:.1f}" == "0.7"
    assert (found["diver"].expected, f"{found['diver'].measured:.2f}") == (2.7, "2.72")
    assert f"{found['half'].expected:.1f}" == "484.4"
    assert (found["walls"].expected, f"{found['walls'].measured:.0f}") == (325.0, "320")
    assert f"{100 * found['walls'].deviation:.1f}" == "1.5"
    assert (f"{found['shift'].expected:.0f}", f"{found['shift'].measured:.0f}") == ("415", "408")
    assert f"{100 * found['shift'].deviation:.1f}" == "1.8"
