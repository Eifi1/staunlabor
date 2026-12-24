"""The oil film's engine against what its page states.

Every figure in the page's catalogue sentences is asserted here: Franklin's half acre
and his spoon, Rayleigh's tub, the four schools' patches, Langmuir's molecules, a
mole's molecules as cubes and in his shape, what a wrong width does to them, the litre
of oil and the first colour; the status lines' cases; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import oil_monolayer, oilfilm_figures

pytestmark = pytest.mark.unit

AVOGADRO = 6.02214076e23
#: Langmuir 1917, Table I: carbon atoms, room a molecule nm², height of its film nm.
PALMITIC, STEARIC, CEROTIC = (16, 0.21, 2.40), (18, 0.22, 2.50), (26, 0.25, 3.10)
OLEIC, TRIOLEIN = (0.46, 1.12), (1.26, 1.30)
#: His "square root of cross-section", nm: oleic acid's and triolein's width.
OLEIC_WIDE, TRIOLEIN_WIDE = 0.68, 1.12
OLEIC_G_MOL = 282.468
#: The teaching sheet of Bayreuth: 7.4·10²³ from a radius of 6.5 cm.
BAYREUTH = 7.4e23


def read(place: str, oil_nl: float, read_m: float, error: float = 0.05, slender: float = 1.0):
    return oilfilm_figures(oil_monolayer.Reading(place, oil_nl, read_m, error, slender))


def test_half_an_acre_is_2000_square_metres_and_50_8_metres_as_a_circle() -> None:
    assert pytest.approx(2000, rel=0.015) == oil_monolayer.HALF_ACRE_M2
    assert oil_monolayer.MEASURED[-1][2] == pytest.approx(50.8, abs=0.05)
    assert pytest.approx(oil_monolayer.HALF_ACRE_M2, rel=1e-3) == 2420 * 0.9144**2


def test_the_heights_of_others_are_as_the_page_says() -> None:
    by_name: dict[str, list[float]] = {"school": [], "rayleigh": [], "franklin": []}
    for name, oil, width in oil_monolayer.MEASURED:
        by_name[name].append(oil_monolayer.height_nm(oil, width))
    assert len(by_name["school"]) == 4
    assert (round(min(by_name["school"]), 2), round(max(by_name["school"]), 1)) == (0.75, 1.9)
    assert round(by_name["rayleigh"][0], 1) == 1.6
    assert [round(h, 1) for h in by_name["franklin"]] == [1.0, 2.5]
    # 0.81 mg at 0.9 g/cm³ are 0.9 µL.
    assert pytest.approx(0.9) == 0.81 / 0.9


def test_a_thinned_drop_brings_ten_nanolitres_and_the_spoon_two_hundred_thousand_times_as_much() -> None:
    assert pytest.approx(10) == 0.02 / 2000 * 1e6
    assert oil_monolayer.Reading().oil_nl == 10
    oils = [oil for _, oil, _ in oil_monolayer.MEASURED]
    assert oils[-2] / min(oils) == pytest.approx(200_000)


def test_the_patch_lies_one_molecule_high_whatever_the_oil() -> None:
    for place, oils in (("dish", (5, 10, 60)), ("tub", (100, 720)), ("pond", (5e5, 5e6))):
        for oil in oils:
            width = oil_monolayer.patch_m(place, oil)
            assert oil_monolayer.height_nm(oil, width) == pytest.approx(oil_monolayer.PLACES[place].film_nm)
    ten, hundred = oil_monolayer.patch_m("tub", 50), oil_monolayer.patch_m("tub", 500)
    assert (hundred / ten) ** 2 == pytest.approx(10)
    # The dish never fills, nor does the pond; the tub does.
    assert not read("dish", 60, 0.26).full and not read("pond", 5e6, 70).full
    assert not read("tub", 720, 0.84).full and read("tub", 730, 0.84).full
    assert read("tub", 730, 0.84).film_nm > 1.30


def test_langmuir_s_acids_take_nearly_the_same_room_and_stand_at_different_heights() -> None:
    rooms = [room for _, room, _ in (PALMITIC, STEARIC, CEROTIC)]
    assert (min(rooms), max(rooms)) == (0.21, 0.25)
    assert [n for n, _, _ in (PALMITIC, STEARIC, CEROTIC)] == [16, 18, 26]
    assert CEROTIC[2] / PALMITIC[2] > 1.25
    # His heights are his molecules' volume over their room, with the page's density and constant.
    for place, (room, height) in (("dish", OLEIC), ("pond", TRIOLEIN)):
        volume = oil_monolayer.PLACES[place].molar_m3 / AVOGADRO * 1e27
        assert volume / room == pytest.approx(height, rel=0.02)
        assert oil_monolayer.PLACES[place].film_nm == height


def test_a_mole_of_cubes_is_too_few_and_langmuir_s_shape_leads_back() -> None:
    width = oil_monolayer.patch_m("dish", 10)
    assert round(read("dish", 10, width).mole / 1e23, 1) == 2.2
    shape = OLEIC[1] / OLEIC_WIDE
    assert f"{shape:.2f}" == "1.65"
    assert round(read("dish", 10, width, slender=shape).mole / 1e23, 1) == 6.1
    # With the rounded figure the page gives, too.
    assert round(read("dish", 10, width, slender=1.65).mole / 1e23, 1) == 6.1
    # The slider's marks: 1.6 in the dish, 1.2 for olive oil.
    assert round(TRIOLEIN[1] / TRIOLEIN_WIDE, 1) == 1.2
    assert round(OLEIC_G_MOL) == 282


def test_a_width_a_tenth_too_large_makes_the_molecules_1_77_times_as_many() -> None:
    width = oil_monolayer.patch_m("dish", 10)
    right, wide = read("dish", 10, width), read("dish", 10, 1.1 * width)
    assert wide.mole / right.mole == pytest.approx(1.77, abs=0.005)
    assert right.film_nm / wide.film_nm == pytest.approx(1.1**2)
    assert (round(100 * width, 1), round(110 * width, 1)) == (10.7, 11.7)
    # The powers of a small error: twice in the height, six times in the number.
    little = read("dish", 10, 1.001 * width)
    assert (right.film_nm / little.film_nm - 1) / 0.001 == pytest.approx(2, rel=0.01)
    assert (little.mole / right.mole - 1) / 0.001 == pytest.approx(6, rel=0.01)


def test_bayreuth_s_cubes_come_right_because_two_errors_nearly_cancel() -> None:
    shown = read("dish", 10, 0.13)
    assert shown.mole == pytest.approx(BAYREUTH, rel=0.005)
    # The wider patch alone: over three times too many; the cube alone: under half.
    width = oil_monolayer.patch_m("dish", 10)
    assert shown.mole / read("dish", 10, width).mole > 3
    assert read("dish", 10, width).mole / AVOGADRO < 0.4
    assert shown.mole / AVOGADRO < 1.25


def test_the_error_s_range_is_the_two_widths() -> None:
    shown = read("pond", 2e6, 44, error=0.1)
    assert shown.low_nm == pytest.approx(oil_monolayer.height_nm(2e6, 44 * 1.1))
    assert shown.high_nm == pytest.approx(oil_monolayer.height_nm(2e6, 44 * 0.9))
    assert shown.mole_low < shown.mole < shown.mole_high
    assert shown.mole_high / shown.mole == pytest.approx(1.1**6)
    sharp = read("pond", 2e6, 44, error=0)
    assert sharp.low_nm == sharp.film_nm == sharp.high_nm


def test_a_litre_covers_0_77_square_kilometres_and_colours_need_a_hundred_times_the_height() -> None:
    film = oil_monolayer.PLACES["pond"].film_nm
    assert round(1e-3 / (film * 1e-9) / 1e6, 2) == 0.77
    assert oil_monolayer.FIRST_COLOUR_NM == 150
    assert 100 < oil_monolayer.FIRST_COLOUR_NM / film < 120


def test_the_places_are_as_wide_as_the_page_says_and_the_model_gives_the_spoon_44_metres() -> None:
    assert [place.water_m for place in oil_monolayer.PLACES.values()] == [0.30, 0.84, 90.0]
    assert round(oil_monolayer.patch_m("pond", 2e6)) == 44
    assert read("tub", 900, 0.84).full


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"place": "sea"}, "dish, the tub or the pond"),
        ({"oil_nl": 4.0}, "so much oil"),
        ({"oil_nl": 61.0}, "so much oil"),
        ({"oil_nl": math.nan}, "so much oil"),
        ({"read_m": 0.002}, "diameter read"),
        ({"read_m": 0.31}, "diameter read"),
        ({"error": -0.01}, "at most a fifth"),
        ({"error": 0.21}, "at most a fifth"),
        ({"slender": 0.9}, "1 to 6 times"),
        ({"slender": 6.1}, "1 to 6 times"),
    ],
)
def test_it_refuses_what_makes_no_sense(change: dict[str, object], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        oil_monolayer.Reading(**change)  # type: ignore[arg-type]


def test_the_checks_say_what_their_words_say() -> None:
    by_key = {r.key: r for r in results("oilfilm")}
    assert set(by_key) == {"rayleigh", "franklin", "room", "cubes", "shape", "sixth"}
    assert round(by_key["rayleigh"].measured, 2) == 1.62 and by_key["rayleigh"].expected == 1.63
    assert round(by_key["franklin"].expected, 2) == 0.99
    assert round(by_key["room"].expected, 1) == 10.6
    assert abs(by_key["room"].measured / by_key["room"].expected - 1) < 0.01
    assert round(by_key["cubes"].measured, 1) == 7.4
    assert round(by_key["shape"].measured, 2) == 6.09
    assert round(by_key["sixth"].expected, 2) == 1.77
    # Bayreuth's height: 7.53·10⁻⁸ cm.
    assert round(oil_monolayer.height_nm(10, 0.13) / 10, 4) == 0.0753
