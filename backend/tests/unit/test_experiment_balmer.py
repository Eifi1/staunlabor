"""Light gives the element away (``hydrogen_lines.py``, the page ``balmer``): the
engine against the measured lines, and every figure the page's prose states."""

import math
from dataclasses import replace
from itertools import combinations, pairwise

import pytest

from staunlabor.domain.experiments import hydrogen_lines as h

#: The NIST Atomic Spectra Database's measured lines, nm (read 2026-12-23): in air, and
#: in vacuum for the last two; and what it takes to free hydrogen's electron, eV.
NIST_NM = {(3, 2): 656.279, (4, 2): 486.135, (5, 2): 434.0472, (6, 2): 410.1734, (7, 2): 397.0075}
NIST_LYMAN = 121.56701
NIST_IONISATION = 13.598434599702
#: The lowest step helium's yellow line can start from in absorption, and the lowest of
#: its five lines' (NIST), eV; the sun's surface, K, and Boltzmann's constant, eV/K.
HELIUM_YELLOW_FROM = 20.964
HELIUM_LOWEST_FROM = 20.616
SUN_K = 5772.0
BOLTZMANN = 8.617333262e-5
#: The yellow line of 1868 as English Wikipedia's "Helium" has it, nm.
YELLOW_1868 = 587.49
#: Helium's share of the mass of the sun's surface, the photosphere (English Wikipedia's "Sun",
#: read 2026-12-23: 24.85 % in its table, 23.8 % after Lodders 2003 in its text).
HELIUM_IN_THE_SURFACE = (0.2485, 0.238)


def look(**changes) -> h.LinesFigures:
    claims = changes.pop("claims", ())
    return h.figures(replace(h.Look(), **changes), claims)


# ── hydrogen's formula ──────────────────────────────────────────────────────


def test_the_formula_gives_the_measured_lines_to_a_hundred_thousandth():
    for (upper, lower), measured in NIST_NM.items():
        got = look(upper=upper, lower=lower)
        assert got.in_air
        assert got.shown_nm == pytest.approx(measured, rel=1.5e-5)
    assert look().shown_nm - NIST_NM[3, 2] == pytest.approx(0.009, abs=0.0005)
    lyman = look(upper=2, lower=1)
    assert not lyman.in_air
    assert lyman.shown_nm == pytest.approx(NIST_LYMAN, rel=1.5e-5)
    assert -h.level_ev(1) == pytest.approx(NIST_IONISATION, rel=1.5e-5)


def test_the_steps_and_the_jumps_have_the_energies_the_page_writes():
    assert [round(h.level_ev(n), 2) for n in (1, 2, 3, 4)] == [-13.6, -3.4, -1.51, -0.85]
    assert [round(look(upper=n).photon_ev, 2) for n in (3, 4, 5, 6)] == [1.89, 2.55, 2.86, 3.02]
    for upper in range(3, 21):
        got = look(upper=upper)
        assert got.photon_ev == pytest.approx(h.level_ev(upper) - h.level_ev(2), rel=1e-12)


def test_the_four_visible_lines_are_the_jumps_from_three_to_six():
    visible = [n for n in range(3, h.TOP_STEP + 1) if look(upper=n).band == "visible"]
    assert visible == [3, 4, 5, 6]
    assert [round(look(upper=n).shown_nm, 1) for n in visible] == [656.3, 486.1, 434.1, 410.2]
    assert look(upper=7).band == "ultraviolet"
    assert look(upper=7).shown_nm == pytest.approx(397.0, abs=0.05)
    # The other series: all ultraviolet, all infrared.
    assert {look(upper=n, lower=1).band for n in range(2, 21)} == {"ultraviolet"}
    for lower in (3, 4):
        assert {look(upper=n, lower=lower).band for n in range(lower + 1, 21)} == {"infrared"}


def test_the_series_have_their_names_and_their_ends():
    names = [look(upper=9, lower=n).series for n in (1, 2, 3, 4)]
    assert names == ["lyman", "balmer", "paschen", "brackett"]
    assert [round(look(upper=9, lower=n).limit_nm, 1) for n in (1, 2, 3)] == [91.2, 364.6, 820.4]
    for lower in (1, 2, 3, 4):
        assert look(upper=20, lower=lower).shown_nm > look(upper=20, lower=lower).limit_nm


def test_balmer_s_four_fractions_are_the_formula():
    number = h.limit_nm(2)
    for upper, fraction in zip((3, 4, 5, 6), (9 / 5, 4 / 3, 25 / 21, 9 / 8), strict=True):
        assert h.vacuum_nm(upper, 2) == pytest.approx(number * fraction, rel=1e-12)
    # Balmer's own number, 364.56, is a ten-thousandth below.
    assert look().limit_nm / 364.56 - 1 == pytest.approx(1.1e-4, abs=1e-5)


def test_the_measured_lines_lie_on_balmer_s_straight_line():
    for upper, (nm, _) in zip((6, 5, 4, 3), h.LAMPS["hydrogen"], strict=True):
        on_the_line = h.level_ev(upper) - h.level_ev(2)
        assert h.photon_ev(nm, in_air=True) == pytest.approx(on_the_line, rel=1.5e-5)
        in_vacuum, _ = h.shown_nm(h.vacuum_nm(upper, 2))
        assert h.photon_ev(in_vacuum, in_air=True) == pytest.approx(on_the_line, rel=1e-8)
    assert -h.level_ev(2) == pytest.approx(3.4, abs=0.005)


def test_the_moving_nucleus_lengthens_and_the_air_shortens_the_red_wave():
    assert h.rydberg_h() == pytest.approx(10_967_758, abs=1)
    at_rest = 1e9 / (h.R_INFINITY * (1 / 4 - 1 / 9))
    assert h.vacuum_nm(3, 2) - at_rest == pytest.approx(0.36, abs=0.005)
    assert h.vacuum_nm(3, 2) == pytest.approx(656.47, abs=0.005)
    assert look().shown_nm == pytest.approx(656.29, abs=0.005)
    assert h.air_index(656.4632) == pytest.approx(656.4632 / 656.2819, rel=1e-7)
    assert h.air_index(410.28991) == pytest.approx(410.28991 / 410.17415, rel=1e-7)


# ── the lamps, the sun and the comparison ───────────────────────────────────


def test_the_card_holds_what_its_rule_says():
    assert {e: len(lines) for e, lines in h.LAMPS.items()} == {
        "hydrogen": 4,
        "helium": 5,
        "neon": 26,
        "sodium": 2,
        "mercury": 7,
    }
    for element, lines in h.LAMPS.items():
        places = [nm for nm, _ in lines]
        assert places == sorted(places), element
        assert all(h.VIOLET_NM < nm < h.RED_NM for nm in places)
        assert all(b - a >= 0.1 for a, b in pairwise(places)), element
        assert min(share for _, share in h.relative(element)) >= 0.075


def test_the_sun_shows_hydrogen_and_sodium_with_every_line():
    got = look(light="sun", claims=("hydrogen", "sodium"))
    assert got.there == {"hydrogen": 4, "helium": 0, "neon": 1, "sodium": 2, "mercury": 0}
    assert got.found == ("hydrogen", "sodium")
    # 18 in the table, two of them a hundredth of a nanometre apart; six are explained.
    assert (len(h.SUN), got.lines, got.explained) == (18, 17, 6)
    assert not got.fits
    makers = [maker for _, maker in h.SUN]
    assert {m: makers.count(m) for m in set(makers)} == {
        "hydrogen": 4,
        "sodium": 2,
        "iron": 6,
        "magnesium": 3,
        "calcium": 1,
        "oxygen": 2,
    }


def test_neon_s_one_hit_in_the_sun_is_a_chance_neighbour_of_iron():
    hits = [(nm, sun, who) for nm, _ in h.LAMPS["neon"] for sun, who in h.SUN if abs(nm - sun) < 0.1]
    assert [who for _, _, who in hits] == ["iron"]
    assert hits[0][1] - hits[0][0] == pytest.approx(0.06, abs=0.005)
    assert look(light="sun", sharp_nm=0.05).there["neon"] == 0


def test_helium_s_yellow_line_stands_beside_sodium_s_pair():
    d3 = h.LAMPS["helium"][3][0]
    d2, d1 = (nm for nm, _ in h.LAMPS["sodium"])
    assert d1 - d2 == pytest.approx(0.6, abs=0.005)
    assert d2 - d3 == pytest.approx(1.4, abs=0.05)
    assert d1 - d3 == pytest.approx(2.0, abs=0.05)
    assert abs(YELLOW_1868 - d3) < 0.1 and d2 - YELLOW_1868 > 1.4
    # At 2.5 nm sodium passes for helium's lamp, sharp it does not.
    lamp = {"light": "riddle", "riddle": 3}
    assert look(**lamp, sharp_nm=2.5, claims=("helium",)).fits
    assert look(**lamp, sharp_nm=2.5, claims=("helium", "sodium")).fits
    assert not look(**lamp, claims=("helium",)).fits
    assert (look(**lamp).lines, look(**lamp, sharp_nm=2.5).lines) == (7, 5)


def test_helium_leaves_no_dark_line_because_hardly_an_atom_stands_on_its_step():
    # It is not for want of helium: about a quarter of the surface's mass.
    assert all(abs(share - 0.25) < 0.015 for share in HELIUM_IN_THE_SURFACE)
    assert min(HELIUM_YELLOW_FROM, HELIUM_LOWEST_FROM) > 20.5
    assert math.exp(-HELIUM_LOWEST_FROM / (BOLTZMANN * SUN_K)) < 1e-17


def test_every_riddle_has_one_answer_through_a_sharp_spectroscope():
    claims = [c for k in range(1, 6) for c in combinations(h.ELEMENTS, k)]
    for number, mixed in enumerate(h.RIDDLES):
        fitting = [c for c in claims if look(light="riddle", riddle=number, claims=c).fits]
        assert fitting == [tuple(e for e in h.ELEMENTS if e in mixed)], number
    assert look(claims=("hydrogen",)).fits


def test_a_coarser_look_never_shows_more_lines():
    for light, count in (("hydrogen", 1), ("sun", 1), ("riddle", len(h.RIDDLES))):
        for riddle in range(count):
            seen = [look(light=light, riddle=riddle, sharp_nm=s).lines for s in (0.05, 0.1, 0.5, 1, 2, 3)]
            assert seen == sorted(seen, reverse=True)
    assert [look(sharp_nm=s).lines for s in (0.05, 3.0)] == [4, 4]


# ── what it refuses ─────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    ("changes", "words"),
    [
        ({"light": "moon"}, "the light is one of"),
        ({"riddle": 8}, "8 riddle lamps"),
        ({"sharp_nm": 0.01}, "nm apart"),
        ({"sharp_nm": math.nan}, "nm apart"),
        ({"lower": 0}, "ends on the steps"),
        ({"lower": 5, "upper": 6}, "ends on the steps"),
        ({"upper": 2}, "starts above"),
        ({"upper": 21}, "at most from"),
    ],
)
def test_a_look_outside_the_exhibit_is_refused(changes, words):
    with pytest.raises(ValueError, match=words):
        h.Look(**changes)


def test_unknown_elements_steps_and_waves_are_refused():
    with pytest.raises(ValueError, match="the card has"):
        look(claims=("argon",))
    with pytest.raises(ValueError, match="the card has"):
        h.relative("argon")
    with pytest.raises(ValueError, match="count from 1"):
        h.level_ev(0)
    with pytest.raises(ValueError, match="185 nm"):
        h.air_index(100)
