"""The engine of when all atoms do the same, against the physics its page states.

Every figure in the page's sentences is asserted here: the onset, what sits in the lowest state above and below it,
what ordinary atoms would do, the room in the higher states, the picture's blur, the waves, and the refusals.
"""

from __future__ import annotations

import itertools
import json
import math
from dataclasses import astuple, replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import condensate as checks
from staunlabor.domain.experiments import bose_einstein_gas as e

pytestmark = pytest.mark.unit

PAGE = e.Gas()
LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/condensate"
#: Anderson and others 1995: "2000 atoms" in the end, and the axial width "about a factor of 2 larger" than without
#: repulsion, in words.
LEFT_ATOMS = 2000
TWICE = {
    "de-CH": "doppelt so breit",
    "en": "twice as wide",
    "es": "doble de ancho",
    "fr": "deux fois plus large",
    "it": "il doppio",
    "hu": "kétszer olyan széles",
    "zh": "两倍",
}


def at(nk: float, **changes: float) -> e.GasFigures:
    return e.figures(replace(PAGE, temperature_nk=nk, **changes))


def test_the_page_starts_above_the_onset_with_hardly_an_atom_in_the_lowest_state():
    assert astuple(PAGE) == (40_000, 187.0, 400.0)
    f = e.figures(PAGE)
    assert f"{f.onset_nk:.0f}" == "289" and f"{f.step_nk:.1f}" == "9.0"
    assert f"{f.ground:.1f}" == "0.7"
    # The heat is worth 32 steps at the onset: no atom lacks the means to reach the second step.
    assert f"{f.onset_nk / f.step_nk:.0f}" == "32"


def test_half_as_hot_most_atoms_sit_in_the_lowest_state():
    f = at(150)
    assert f"{100 * f.share:.0f}" == "84"
    # Ordinary atoms: some 8 of the 40 000.
    assert f"{f.ordinary:.1f}" == "7.8"
    assert f"{100 * at(200).share:.0f}" == "64" and f"{at(200).ordinary:.1f}" == "3.4"
    assert f"{100 * at(100).share:.0f}" == "95"


def test_the_onset_is_sudden():
    # From 300 to 260 nK, a seventh colder: seven atoms, then over 8000.
    assert f"{at(300).ground:.0f}" == "7"
    assert 8500 < at(260).ground < 8700


def test_only_a_few_share_the_state_just_below_the_onset_and_most_at_three_quarters_of_it():
    assert at(280).share < 0.03
    assert at(225).share < 0.5 < at(220).share
    # The cloud starts not even half a millionth of a degree above absolute zero.
    assert PAGE.temperature_nk < 500


def test_the_room_in_the_higher_states_shrinks_with_the_cube():
    step = e.step_nk(187)
    # At 200 nK the higher states hold 14 600 atoms at most, and 25 400 are left over.
    assert f"{e.room(200 / step):.0f}" == "14594"
    assert at(200).ground == pytest.approx(40_000 - e.room(200 / step), rel=1e-3)
    # Half as hot, an eighth of the room, in a large trap.
    assert e.room(400) / e.room(200) == pytest.approx(8, rel=0.01)
    assert e.room(400) == pytest.approx(e.ZETA_3 * 400**3, rel=0.01)
    # For the page's gas the room falls below 40 000 a little before the onset for endlessly many.
    assert e.room(283 / step) > 40_000 > e.room(282 / step)


def test_all_states_together_hold_the_atoms():
    for atoms, heat in itertools.product((1000, 40_000, 1e6), (0.6, 5.0, 30.0, 90.0)):
        ground = e.ground_atoms(atoms, heat)
        z = ground / (1 + ground)
        rest = sum((n + 1) * (n + 2) / 2 / (math.exp(n / heat) / z - 1) for n in range(1, math.ceil(40 * heat)))
        assert ground + rest == pytest.approx(atoms, rel=1e-8)


def test_the_colder_the_more_and_never_all():
    for atoms in e.ATOMS:
        points = e.curve(atoms)
        assert len(points) == e.CURVE and points[-1][0] == e.CURVE_TO
        for (_, cold, cold_ordinary), (_, warm, warm_ordinary) in itertools.pairwise(points):
            assert 1 > cold > warm > 0 and cold_ordinary > warm_ordinary
        # More atoms, a sharper onset; below it always more than ordinary atoms.
        assert all(share > ordinary for _, share, ordinary in points)
    few, many = ({p[0]: p[1] for p in e.curve(n)} for n in e.ATOMS)
    assert few[1.05] > 40 * many[1.05]


def test_few_atoms_begin_a_little_colder():
    # Dalfovo and others, equation 20: 0.73·N^(−1/3) lower, two per cent for the page's atoms.
    assert f"{73 * 40_000 ** (-1 / 3):.0f}" == "2"
    shift = math.pi**2 / 6 / (2 * e.ZETA_3 ** (2 / 3))
    assert f"{shift:.2f}" == "0.73"
    assert f"{(1 / e.ZETA_3) ** (1 / 3):.2f}" == "0.94"
    # Measured, 0.94 ± 0.05 (Ensher and others 1996): the ideal gas's one lies in it as well, but barely not.
    measured, error = 0.94, 0.05
    assert measured - error < 1 - shift * 40_000 ** (-1 / 3) < measured + error
    assert not measured - error < 1 < measured + error


def test_two_like_atoms_sit_together_more_often():
    """Two atoms, two states: four ways if they can be told apart, three if not; together in two of them."""
    apart = set(itertools.product("ab", repeat=2))
    alike = {tuple(sorted(way)) for way in apart}
    assert len(apart) == 4 and len(alike) == 3
    for ways in (apart, alike):
        assert sum(one == other for one, other in ways) == 2


def test_the_waves_overlap_at_the_onset():
    f = e.figures(PAGE)
    assert f"{f.wave_um:.2f}" == "0.30"
    assert f"{at(f.onset_nk).wave_um:.2f}" == "0.35"
    # At 20 °C 27 000 times shorter than at the start.
    assert f"{math.sqrt(293.15 / 400e-9):.0f}" == "27072"
    # nλ³ = ζ(3/2) = 2.612 in the middle: the wave is 1.38 times the atoms' distance.
    zeta = sum(k**-1.5 for k in range(1, 100_001)) + 2 / math.sqrt(100_000.5)
    assert f"{zeta:.3f}" == "2.612" and f"{zeta ** (1 / 3):.2f}" == "1.38"


def test_the_picture_holds_every_atom_and_its_middle_grows():
    typical = (40_000 / e.ZETA_3) ** (1 / 3)
    peak = 0.5 + e.BLUR**2 * typical
    for nk in (290, 200, 50):
        f = at(nk)
        heights = e.profile(replace(PAGE, temperature_nk=nk), f.ground)
        radii = [1.5 * e.REACH * i / e.POINTS * math.sqrt(typical) for i in range(e.POINTS + 1)]
        ring = 2 * math.pi * (radii[1] - radii[0])
        # Atoms over all, in the unit of the middle's height if all sat in the lowest state.
        assert sum(h * r * ring for h, r in zip(heights, radii, strict=True)) == pytest.approx(
            2 * math.pi * peak, rel=0.01
        )
        assert heights == sorted(heights, reverse=True)
    middles = [e.profile(replace(PAGE, temperature_nk=nk), at(nk).ground)[0] for nk in (400, 260, 150, 29)]
    assert [f"{m:.2f}" for m in middles] == ["0.08", "0.32", "0.87", "1.00"]
    # Without the camera's blur the peak would stand nearly seven times as high.
    assert f"{peak / 0.5:.1f}" == "6.8"


def test_even_in_the_lowest_state_the_atoms_are_not_quite_still():
    mass = e.RUBIDIUM_U * e.UNIT_KG
    assert f"{math.sqrt(e.PLANCK * 187 / (2 * mass)) * 1000:.2f}" == "0.66"
    f = e.figures(PAGE)
    assert f"{f.edge_mm_s:.1f}" == "15.8"
    # The typical speed along one direction at the start.
    assert f"{math.sqrt(e.BOLTZMANN * 400e-9 / mass) * 1000:.1f}" == "6.2"


def test_a_tighter_trap_and_more_atoms_raise_the_onset():
    assert e.onset_nk(40_000, 100) == pytest.approx(e.onset_nk(40_000, 50) * 2, rel=1e-12)
    assert e.onset_nk(800_000, 187) == pytest.approx(e.onset_nk(100_000, 187) * 2, rel=1e-12)
    assert f"{e.onset_nk(1000, 50):.0f}" == "23" and f"{e.onset_nk(1e6, 200):.0f}" == "903"


def test_what_the_page_does_not_take_is_refused():
    for change, message in (
        ({"atoms": 999}, "1000 to 1e"),
        ({"trap_hz": 201}, "50 to 200 swings"),
        ({"temperature_nk": 4.9}, "5 to 1000 nanokelvin"),
        ({"temperature_nk": math.nan}, "5 to 1000 nanokelvin"),
    ):
        with pytest.raises(ValueError, match=message):
            replace(PAGE, **change)


def test_the_checks_hold_and_say_how_near():
    off = {}
    for case in checks.CASES:
        expected, measured = case.expected(), case.measured()
        off[case.key] = measured / expected - 1
        assert abs(off[case.key]) <= case.tolerance, case.key
    by_key = {case.key: case for case in checks.CASES}
    assert f"{by_key['onset'].expected():.0f}" == "289"
    assert f"{by_key['onset'].setting['trap_hz']:.1f}" == "187.5"
    assert f"{by_key['many'].expected():.1f}" == "87.5" and f"{by_key['many'].measured():.1f}" == "86.9"
    assert f"{by_key['many'].setting['temperature_nk']:.0f}" == "422"
    assert f"{by_key['few'].expected():.1f}" == "82.0" and f"{by_key['few'].measured():.1f}" == "81.4"
    assert f"{by_key['few'].setting['temperature_nk']:.0f}" == "42"
    assert f"{by_key['ordinary'].expected():.2f}" == "7.84"
    assert f"{by_key['wave'].expected():.3f}" == "0.454"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_words_have_the_first_condensate_s_atoms_and_width(code: str):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["condensate"]
    assert str(LEFT_ATOMS) in page["model"]["measured"] and "170" in page["model"]["measured"]
    assert TWICE[code] in page["model"]["real"]


def test_the_first_condensate_s_figures_are_the_source_s():
    """Anderson and others 1995: about 170 nK (abstract)."""
    assert "170 nanokelvin" in checks._FIRST.quote and "(1995)" in checks._FIRST.cite
    # The reckoning as the page describes it: thirty times the heat, 48 halvings, sixty bells.
    assert (e.CUT, e.HALVINGS, e.TERMS) == (30, 48, 60)
