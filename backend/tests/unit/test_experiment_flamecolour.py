"""A pinch of salt turns the flame yellow: the engine against what its page states.

Every figure in the prose is asserted here: how few atoms shine, how much better the eye sees
sodium than lithium and potassium, how many of their atoms look as bright as one of sodium's,
what the panes of blue glass let through, and what each flame's colour is.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour, flamecolour_figures
from staunlabor.domain.experiments import flame_colours as f

PAGE = f.Look()

#: A Bunsen burner's flame, °C, the air closed and open (Wikipedia, "Flame", §Common flame temperatures).
BUNSEN_C = (900, 1600)
#: Kirchhoff and Bunsen 1860: the lithium in a bead whose red the naked eye did not see beside sodium's yellow; the
#: sodium chlorate they burnt, mg, the room, m³, and the minutes its yellow line stayed.
LITHIUM_IN_THE_BEAD = 1 / 1000
BURNT_MG, ROOM_M3, STAYED_MIN = 3, 60, 10
#: Potassium's weaker lines (NIST: nm in air, A, 2J + 1, eV), left out of the page's flame.
WEAKER = (
    (534.297, 3.86e5, 4, 3.929824),
    (535.957, 4.86e5, 6, 3.929791),
    (578.238, 1.186e6, 2, 3.753529),
    (580.175, 2.348e6, 2, 3.753529),
    (581.215, 2.86e5, 4, 3.742556),
    (583.189, 3.71e5, 6, 3.742493),
    (691.108, 2.500e6, 2, 3.403454),
    (693.877, 4.956e6, 2, 3.403454),
)
#: The free strontium atom's strongest visible line, nm, and the intensities of it and of the next (NIST, Sr I).
STRONTIUM_ATOM_NM = 460.7331
STRONTIUM_ATOM_INTENSITIES = (29000, 14000)
#: SrOH's bands in flames, nm (van der Hurk, Hollander and Alkemade 1974).
SROH_NM = (606, 647, 669, 682)


def look(**changes):
    return flamecolour_figures(replace(PAGE, **changes))


def hue(rgb):
    _red, green, blue = rgb
    if blue == max(rgb):
        return "blue"
    if green == max(rgb):
        return "green"
    return "red" if green < 0.1 else "orange"


def eye(nm):
    return colour.matching(nm)[1]


# ── the atoms ───────────────────────────────────────────────────────────────


def test_only_a_few_atoms_in_a_million_are_ready_to_shine():
    assert 1e6 * look().excited == pytest.approx(3.9, abs=0.05)
    assert 1e6 * look(kelvin=2500.0).excited == pytest.approx(172, abs=0.5)
    # Ten kelvins more: 8 per cent at 1800 K, 4 at 2500 K.
    assert look(kelvin=1810.0).excited / look().excited == pytest.approx(1.08, abs=0.005)
    assert look(kelvin=2510.0).excited / look(kelvin=2500.0).excited == pytest.approx(1.04, abs=0.005)


def test_the_flame_starts_as_hot_as_a_bunsen_burner_s():
    assert BUNSEN_C[0] + 273 < PAGE.kelvin < BUNSEN_C[1] + 273
    assert (PAGE.metal, PAGE.sodium, PAGE.panes) == ("copper", 0.0, 0)


def test_the_eye_sees_sodium_far_better_than_lithium_and_potassium():
    sodium, lithium, potassium = (f.ATOMS[atom] for atom in ("sodium", "lithium", "potassium"))
    assert eye(sodium[0][0]) / eye(lithium[3][0]) == pytest.approx(25, abs=0.5)
    assert eye(sodium[0][0]) / eye(potassium[2][0]) == pytest.approx(20_000, rel=0.02)
    assert eye(sodium[0][0]) == pytest.approx(0.77, abs=0.005)
    # The energies the light carries: 2.1, 1.8 and 1.6 eV.
    assert [round(line[3], 1) for line in (sodium[0], lithium[3], potassium[2])] == [2.1, 1.8, 1.6]


def test_one_sodium_atom_looks_as_bright_as_nineteen_hundred_of_potassium():
    assert look(metal="potassium", sodium=0.5).atoms == pytest.approx(1900, abs=50)
    assert look(metal="lithium", sodium=0.5).atoms == pytest.approx(9, abs=0.2)
    # The pinch: 99 per cent of the brightness, one atom in twenty or so.
    assert look(metal="potassium", sodium=0.99).atoms == pytest.approx(20, abs=0.5)
    # Hotter flames favour sodium still more: its light takes more energy.
    counts = [look(metal="potassium", sodium=0.5, kelvin=k).atoms for k in (1500.0, 1800.0, 2100.0, 2700.0)]
    assert counts == sorted(counts)


def test_the_atoms_are_counted_only_where_the_model_knows_them():
    assert look().atoms is None
    assert look(sodium=0.5).atoms is None
    assert look(metal="sodium", sodium=0.5).atoms is None
    assert look(metal="potassium").atoms is None


def test_a_thousandth_of_lithium_is_lost_to_the_naked_eye():
    # In numbers of atoms: of the light of such a bead about one part in nine thousand is red.
    lithium_for_one = look(metal="lithium", sodium=0.5).atoms
    red = LITHIUM_IN_THE_BEAD / lithium_for_one
    assert 1 / red == pytest.approx(9000, rel=0.02)
    assert (BURNT_MG, ROOM_M3, STAYED_MIN) == (3, 60, 10)


def test_potassium_s_weaker_lines_would_change_nothing():
    for kelvin, most in ((1800.0, 0.01), (2700.0, 0.2)):

        def bright(lines, kelvin=kelvin):
            boltzmann = f.BOLTZMANN_EV_K * kelvin
            return sum(g * math.exp(-energy / boltzmann) * a * eye(nm) / nm for nm, a, g, energy in lines)

        assert 0 < bright(WEAKER) / bright(f.ATOMS["potassium"]) < most


# ── the colours ─────────────────────────────────────────────────────────────


def test_every_flame_has_its_colour():
    assert {metal: hue(look(metal=metal).colour) for metal in f.METALS} == {
        "lithium": "red",
        "sodium": "orange",
        "potassium": "red",
        "calcium": "orange",
        "strontium": "red",
        "barium": "green",
        "copper": "green",
        "copper_chloride": "blue",
    }


def test_strontium_s_red_is_not_its_atom_s():
    assert STRONTIUM_ATOM_INTENSITIES[0] > 2 * STRONTIUM_ATOM_INTENSITIES[1]
    assert hue(f.screen([(STRONTIUM_ATOM_NM, 1.0)])) == "blue"
    # The bands with hydrogen and oxygen lie in the red as well.
    assert hue(f.screen([(float(nm), 1.0) for nm in SROH_NM[1:]])) == "red"
    assert min(SROH_NM) > 600


def test_a_pinch_of_salt_turns_every_flame_orange_but_the_blue_one():
    orange = look(metal="sodium").colour
    for metal in f.METALS:
        salted = look(metal=metal, sodium=0.99).colour
        apart = max(abs(a - b) for a, b in zip(salted, orange, strict=True))
        assert (apart < 0.02) == (metal != "copper_chloride"), metal
    assert hue(look(metal="copper_chloride", sodium=0.999).colour) == "orange"


# ── the glass ───────────────────────────────────────────────────────────────


def test_twelve_panes_swallow_sodium_and_let_potassium_through():
    one = look(metal="sodium", panes=1).through, look(metal="potassium", panes=1).through
    assert one == pytest.approx((0.46, 0.92), abs=0.005)
    twelve = look(metal="sodium", panes=12).through, look(metal="potassium", panes=12).through
    assert 100 * twelve[0] == pytest.approx(0.0081, abs=0.00005)
    assert 100 * twelve[1] == pytest.approx(36, abs=0.5)


def test_the_glass_helps_violet_and_blue_and_not_the_orange_and_red_flames():
    left = {m: 100 * look(metal=m, sodium=0.99, panes=12).sodium_behind for m in f.METALS}
    assert left["potassium"] == pytest.approx(2.2, abs=0.05)
    assert left["copper_chloride"] == pytest.approx(3.2, abs=0.05)
    assert left["lithium"] == pytest.approx(86, abs=0.5)
    assert left["calcium"] == pytest.approx(99, abs=0.05)
    assert left["barium"] == pytest.approx(78, abs=0.5)
    assert left["copper"] == pytest.approx(79, abs=0.5)
    assert left["strontium"] == pytest.approx(98, abs=0.5)


def test_one_pane_lets_the_greens_and_lithium_s_red_through_little_better_than_the_yellow():
    for metal in ("barium", "copper", "lithium"):
        assert 0.57 < look(metal=metal, panes=1).through < 0.60, metal
    assert look(metal="sodium", panes=1).through == pytest.approx(0.46, abs=0.005)
    # Violet, blue and the farthest red pass far better.
    assert min(f.transmittance(nm) for nm in (404.4, 430, 456, 768)) > 0.8


def test_no_pane_changes_nothing_and_every_further_one_darkens():
    for metal in f.METALS:
        clear = look(metal=metal, sodium=0.3)
        assert clear.through == pytest.approx(1)
        assert clear.sodium_behind == pytest.approx(clear.sodium)
        assert clear.colour_behind == pytest.approx(clear.colour)
        seen = [look(metal=metal, sodium=0.3, panes=n).through for n in range(f.MOST_PANES + 1)]
        assert seen == sorted(seen, reverse=True)


def test_the_glass_was_measured_at_thirty_six_places_and_is_held_beyond_them():
    assert len(f.GLASS) == 36
    assert f.transmittance(400) == f.transmittance(385) == 0.917
    assert f.transmittance(750) == f.transmittance(780) == 0.919
    assert f.transmittance(590) == pytest.approx(0.451)
    assert f.transmittance(585) == pytest.approx((0.513 + 0.451) / 2)


# ── what it refuses, and the checks ─────────────────────────────────────────


@pytest.mark.parametrize(
    ("changes", "words"),
    [
        ({"metal": "gold"}, "one of the eight"),
        ({"sodium": 1.0}, "0 to 0.999"),
        ({"sodium": -0.1}, "0 to 0.999"),
        ({"sodium": math.nan}, "0 to 0.999"),
        ({"panes": 17}, "whole panes"),
        ({"panes": 1.5}, "whole panes"),
        ({"panes": True}, "whole panes"),
        ({"kelvin": 1400.0}, "1500 to 2700"),
        ({"kelvin": math.inf}, "1500 to 2700"),
    ],
)
def test_a_look_outside_the_exhibit_is_refused(changes, words):
    with pytest.raises(ValueError, match=words):
        look(**changes)


def test_the_checks_hold():
    found = results("flamecolour")
    assert [r.key for r in found] == ["warmer", "lamp", "ready", "potassium", "lithium", "glass"]
    for result in found:
        assert result.deviation <= result.tolerance, result.key
